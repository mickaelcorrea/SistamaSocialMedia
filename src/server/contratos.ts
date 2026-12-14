import { and, asc, desc, eq, inArray, isNotNull, lte } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import { clientes, contratos, linksDocumento, organization } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { hojeSP } from "@/lib/conteudo-ui";
import { AVISO_DIAS, documentoValido, PREENCHER, type EnvioContrato } from "@/lib/contrato";
import { pode } from "@/lib/permissions";
import { somaDias } from "@/lib/utils";
import { SemPermissao, type Ator } from "./clientes";
import { ErroRegra } from "./conteudos";

export const contratoSchema = z
  .object({
    clienteId: z.uuid("Escolha o cliente"),
    titulo: z.string().trim().min(2, "Dê um título para o contrato").max(160),
    texto: z.string().trim().min(20, "Escreva o texto do contrato").max(40_000),
    valorCentavos: z.number().int().min(0).max(100_000_000, "O valor máximo é R$ 1.000.000"),
    inicio: z.iso.date("Informe a data de início"),
    fim: z.union([z.literal(""), z.iso.date("Data de término inválida")]).default(""),
  })
  .refine((d) => !d.fim || d.fim > d.inicio, "O término precisa ser depois do início");
export type ContratoEntrada = z.input<typeof contratoSchema>;

function exigir(ator: Ator, acao: "read" | "create" | "update" | "delete") {
  if (!pode(ator.papel, "contrato", acao)) throw new SemPermissao();
}
const idOk = (id: string) => z.uuid().safeParse(id).success;

function paraBanco(entrada: ContratoEntrada) {
  const d = contratoSchema.parse(entrada);
  return { ...d, fim: d.fim || null };
}

export async function listarContratos(ator: Ator) {
  exigir(ator, "read");
  return comOrganizacao(ator.organizationId, (tx) =>
    tx
      .select({
        id: contratos.id, titulo: contratos.titulo, status: contratos.status, valorCentavos: contratos.valorCentavos,
        inicio: contratos.inicio, fim: contratos.fim, empresa: clientes.empresa, cor: clientes.cor,
      })
      .from(contratos)
      .innerJoin(clientes, eq(clientes.id, contratos.clienteId))
      .orderBy(desc(contratos.createdAt))
      .limit(300));
}

/** Contratos em vigor que terminam logo ou já terminaram, para o aviso do dashboard */
export async function contratosVencendo(ator: Ator) {
  if (!pode(ator.papel, "contrato", "read")) return [];
  return comOrganizacao(ator.organizationId, (tx) =>
    tx
      .select({ id: contratos.id, empresa: clientes.empresa, fim: contratos.fim, status: contratos.status })
      .from(contratos)
      .innerJoin(clientes, eq(clientes.id, contratos.clienteId))
      .where(and(eq(contratos.status, "assinado"), isNotNull(contratos.fim), lte(contratos.fim, somaDias(hojeSP(), AVISO_DIAS))))
      .orderBy(asc(contratos.fim)));
}

export async function obterContrato(ator: Ator, id: string) {
  exigir(ator, "read");
  if (!idOk(id)) return null;
  const [l] = await comOrganizacao(ator.organizationId, (tx) =>
    tx.select({ c: contratos, empresa: clientes.empresa }).from(contratos).innerJoin(clientes, eq(clientes.id, contratos.clienteId)).where(eq(contratos.id, id)).limit(1));
  return l ? { ...l.c, empresa: l.empresa } : null;
}

async function exigirCliente(ator: Ator, clienteId: string) {
  const [c] = await comOrganizacao(ator.organizationId, (tx) => tx.select({ id: clientes.id }).from(clientes).where(eq(clientes.id, clienteId)).limit(1));
  if (!c) throw new ErroRegra("Cliente não encontrado.");
}

export async function criarContrato(ator: Ator, entrada: ContratoEntrada) {
  exigir(ator, "create");
  const d = paraBanco(entrada);
  await exigirCliente(ator, d.clienteId);
  return comOrganizacao(ator.organizationId, async (tx) => (await tx.insert(contratos).values({ ...d, organizationId: ator.organizationId, criadoPor: ator.userId }).returning())[0]);
}

/** Só em rascunho: o texto que o cliente recebeu ou aceitou não muda */
export async function atualizarContrato(ator: Ator, id: string, entrada: ContratoEntrada) {
  exigir(ator, "update");
  if (!idOk(id)) return null;
  const d = paraBanco(entrada);
  await exigirCliente(ator, d.clienteId);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [c] = await tx.update(contratos).set(d).where(and(eq(contratos.id, id), eq(contratos.status, "rascunho"))).returning();
    if (!c) throw new ErroRegra("Este contrato já foi enviado. Volte para rascunho antes de editar.");
    return c;
  });
}

export async function excluirContrato(ator: Ator, id: string) {
  exigir(ator, "delete");
  if (!idOk(id)) return false;
  return comOrganizacao(ator.organizationId, async (tx) => {
    await tx.delete(linksDocumento).where(and(eq(linksDocumento.organizationId, ator.organizationId), eq(linksDocumento.alvoId, id)));
    return (await tx.delete(contratos).where(eq(contratos.id, id)).returning({ id: contratos.id })).length > 0;
  });
}

const nomeDaAgencia = async (organizationId: string) =>
  (await db.select({ nome: organization.name }).from(organization).where(eq(organization.id, organizationId)).limit(1))[0]?.nome ?? "";

function exigirCompleto(texto: string) {
  if (texto.includes(PREENCHER)) throw new ErroRegra("O texto ainda tem partes marcadas com [PREENCHER]. Complete antes de seguir.");
}

export async function enviarContrato(ator: Ator, id: string): Promise<EnvioContrato | null> {
  exigir(ator, "update");
  if (!idOk(id)) return null;
  const agencia = await nomeDaAgencia(ator.organizationId);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [c] = await tx.select().from(contratos).where(eq(contratos.id, id)).for("update").limit(1);
    if (!c) return null;
    if (c.status !== "rascunho" && c.status !== "enviado") throw new ErroRegra("Este contrato já foi aceito ou encerrado.");
    exigirCompleto(c.texto);
    const [cli] = await tx.select().from(clientes).where(eq(clientes.id, c.clienteId)).limit(1);
    if (c.status === "rascunho") await tx.update(contratos).set({ status: "enviado", enviadoEm: new Date() }).where(eq(contratos.id, id));
    // links_documento não tem RLS: o contrato acima já garante que o alvo é desta organização
    const [link] = await tx
      .insert(linksDocumento)
      .values({ organizationId: ator.organizationId, tipo: "contrato", alvoId: id, token: randomBytes(24).toString("base64url") })
      .onConflictDoUpdate({ target: linksDocumento.alvoId, set: { tipo: "contrato" } })
      .returning();
    return { token: link.token, telefone: cli.whatsapp, empresa: cli.empresa, contato: cli.responsavel, agencia, titulo: c.titulo };
  });
}

/** Mudanças feitas pela equipe. "assinado" é para o contrato assinado por fora (papel ou outro serviço). */
export async function mudarStatusContrato(ator: Ator, id: string, para: "rascunho" | "assinado" | "encerrado") {
  exigir(ator, "update");
  if (!idOk(id)) return false;
  const de = { rascunho: ["enviado"], assinado: ["rascunho", "enviado"], encerrado: ["assinado"] } as const;
  if (!(para in de)) return false;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [c] = await tx
      .update(contratos)
      .set(para === "assinado" ? { status: para, assinadoEm: new Date() } : { status: para })
      .where(and(eq(contratos.id, id), inArray(contratos.status, [...de[para]])))
      .returning();
    if (!c) throw new ErroRegra("A situação deste contrato mudou. Recarregue a página.");
    if (para === "assinado") exigirCompleto(c.texto);
    return true;
  });
}

// ------------------------------------------------------------------ página pública do cliente

async function abrirLink(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [l] = await db.select().from(linksDocumento).where(and(eq(linksDocumento.token, token), eq(linksDocumento.tipo, "contrato"))).limit(1);
  return l ?? null;
}

export async function contratoDoCliente(token: string) {
  const link = await abrirLink(token);
  if (!link) return null;
  const agencia = await nomeDaAgencia(link.organizationId);
  const [l] = await comOrganizacao(link.organizationId, (tx) =>
    tx.select({ c: contratos, empresa: clientes.empresa }).from(contratos).innerJoin(clientes, eq(clientes.id, contratos.clienteId)).where(eq(contratos.id, link.alvoId)).limit(1));
  if (!l || l.c.status === "rascunho") return null;
  // O documento de quem aceitou não volta para a página pública
  return {
    agencia, empresa: l.empresa, titulo: l.c.titulo, texto: l.c.texto, status: l.c.status, envio: l.c.enviadoEm?.toISOString() ?? "",
    assinanteNome: l.c.assinanteNome, assinadoEm: l.c.assinadoEm?.toISOString() ?? null,
  };
}

const aceiteSchema = z.object({
  nome: z.string().trim().min(5, "Escreva o seu nome completo").max(120).refine((n) => n.includes(" "), "Escreva o seu nome completo"),
  documento: z.string().max(30),
  concordo: z.literal(true, "Marque que você leu e concorda com o contrato"),
  // Momento do envio que o cliente está vendo: se a agência mudou depois, o aceite não vale
  envio: z.string(),
});
export type AceiteEntrada = { nome: string; documento: string; concordo: boolean; envio: string };

export async function aceitarContrato(token: string, entrada: AceiteEntrada) {
  const d = aceiteSchema.parse(entrada);
  const documento = documentoValido(d.documento);
  if (!documento) throw new ErroRegra("Confira o CPF ou CNPJ.");
  const link = await abrirLink(token);
  if (!link) throw new ErroRegra("Link inválido. Peça um novo para a agência.");
  return comOrganizacao(link.organizationId, async (tx) => {
    const [c] = await tx.select().from(contratos).where(eq(contratos.id, link.alvoId)).for("update").limit(1);
    if (!c || c.status === "rascunho" || c.enviadoEm?.toISOString() !== d.envio) throw new ErroRegra("A agência atualizou este contrato. Recarregue a página para ler a versão atual.");
    if (c.status !== "enviado") throw new ErroRegra("Este contrato já foi aceito.");
    await tx.update(contratos).set({ status: "assinado", assinadoEm: new Date(), assinanteNome: d.nome, assinanteDocumento: documento }).where(eq(contratos.id, c.id));
  });
}
