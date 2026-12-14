import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import { clientes, linksDocumento, organization, propostas, servicos } from "@/db/schema";
import { comOrganizacao, type Tx } from "@/db/tenant";
import { hojeSP } from "@/lib/conteudo-ui";
import { pode } from "@/lib/permissions";
import { totais, type DocumentoProposta, type EnvioProposta } from "@/lib/proposta";
import { criarCliente, SemPermissao, type Ator } from "./clientes";
import { ErroRegra } from "./conteudos";

const centavos = z.number().int().min(0).max(100_000_000, "O valor máximo é R$ 1.000.000");
const itemSchema = z.object({
  nome: z.string().trim().min(2, "Escreva o nome de cada serviço").max(160),
  precoCentavos: centavos,
  qtd: z.number().int().min(1, "A quantidade mínima é 1").max(999),
  mensal: z.boolean(),
});
export const propostaSchema = z.object({
  clienteId: z.union([z.literal(""), z.uuid()]).default(""),
  empresa: z.string().trim().max(120).default(""),
  contato: z.string().trim().max(120).default(""),
  whatsapp: z.string().trim().max(30).default(""),
  titulo: z.string().trim().min(2, "Dê um título para a proposta").max(160),
  descricao: z.string().trim().max(5000).default(""),
  condicoes: z.string().trim().max(2000).default(""),
  validade: z.iso.date("Informe até quando a proposta vale"),
  itens: z.array(itemSchema).min(1, "Coloque pelo menos um serviço").max(40),
});
export type PropostaEntrada = z.input<typeof propostaSchema>;

function exigir(ator: Ator, acao: "read" | "create" | "update" | "delete") {
  if (!pode(ator.papel, "proposta", acao)) throw new SemPermissao();
}
const idOk = (id: string) => z.uuid().safeParse(id).success;

// Com cliente cadastrado, o nome e o contato vêm do cadastro
async function paraBanco(tx: Tx, entrada: PropostaEntrada) {
  const { clienteId, ...d } = propostaSchema.parse(entrada);
  if (clienteId) {
    const [c] = await tx.select().from(clientes).where(eq(clientes.id, clienteId)).limit(1);
    if (!c) throw new ErroRegra("Cliente não encontrado.");
    return { ...d, clienteId, empresa: c.empresa, contato: c.responsavel, whatsapp: c.whatsapp };
  }
  if (d.empresa.length < 2) throw new ErroRegra("Informe para quem é a proposta.");
  return { ...d, clienteId: null };
}

export async function listarPropostas(ator: Ator) {
  exigir(ator, "read");
  return comOrganizacao(ator.organizationId, (tx) => tx.select().from(propostas).orderBy(desc(propostas.createdAt)).limit(300));
}

export async function obterProposta(ator: Ator, id: string) {
  exigir(ator, "read");
  if (!idOk(id)) return null;
  const [p] = await comOrganizacao(ator.organizationId, (tx) => tx.select().from(propostas).where(eq(propostas.id, id)).limit(1));
  return p ?? null;
}

export async function criarProposta(ator: Ator, entrada: PropostaEntrada) {
  exigir(ator, "create");
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [p] = await tx.insert(propostas).values({ ...(await paraBanco(tx, entrada)), organizationId: ator.organizationId, criadoPor: ator.userId }).returning();
    return p;
  });
}

/** Só em rascunho: o que o cliente recebeu não muda sem passar por "voltar para rascunho" */
export async function atualizarProposta(ator: Ator, id: string, entrada: PropostaEntrada) {
  exigir(ator, "update");
  if (!idOk(id)) return null;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const dados = await paraBanco(tx, entrada);
    const [p] = await tx.update(propostas).set(dados).where(and(eq(propostas.id, id), eq(propostas.status, "rascunho"))).returning();
    if (!p) throw new ErroRegra("Esta proposta já foi enviada. Volte para rascunho antes de editar.");
    return p;
  });
}

export async function excluirProposta(ator: Ator, id: string) {
  exigir(ator, "delete");
  if (!idOk(id)) return false;
  return comOrganizacao(ator.organizationId, async (tx) => {
    await tx.delete(linksDocumento).where(and(eq(linksDocumento.organizationId, ator.organizationId), eq(linksDocumento.alvoId, id)));
    return (await tx.delete(propostas).where(eq(propostas.id, id)).returning({ id: propostas.id })).length > 0;
  });
}

const nomeDaAgencia = async (organizationId: string) =>
  (await db.select({ nome: organization.name }).from(organization).where(eq(organization.id, organizationId)).limit(1))[0]?.nome ?? "";

/** Coloca a proposta no ar (se ainda for rascunho) e devolve o que a mensagem do WhatsApp precisa */
export async function enviarProposta(ator: Ator, id: string): Promise<EnvioProposta | null> {
  exigir(ator, "update");
  if (!idOk(id)) return null;
  const agencia = await nomeDaAgencia(ator.organizationId);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [p] = await tx.select().from(propostas).where(eq(propostas.id, id)).for("update").limit(1);
    if (!p) return null;
    if (p.status !== "rascunho" && p.status !== "enviada") throw new ErroRegra("Esta proposta já foi respondida.");
    if (p.validade < hojeSP())
      throw new ErroRegra(p.status === "rascunho" ? "A validade já passou. Escolha uma nova data." : "A validade já passou. Volte para rascunho e escolha uma nova data.");
    if (p.status === "rascunho") await tx.update(propostas).set({ status: "enviada", enviadaEm: new Date() }).where(eq(propostas.id, id));
    // links_documento não tem RLS: a proposta acima já garante que o alvo é desta organização
    const [link] = await tx
      .insert(linksDocumento)
      .values({ organizationId: ator.organizationId, tipo: "proposta", alvoId: id, token: randomBytes(24).toString("base64url") })
      // O mesmo link serve para todos os envios da proposta
      .onConflictDoUpdate({ target: linksDocumento.alvoId, set: { tipo: "proposta" } })
      .returning();
    return { token: link.token, telefone: p.whatsapp, empresa: p.empresa, contato: p.contato, agencia, titulo: p.titulo };
  });
}

/** Mudanças feitas pela equipe: reabrir para editar, ou registrar a resposta que veio por fora do link */
export async function mudarStatusProposta(ator: Ator, id: string, para: "rascunho" | "aprovada" | "recusada") {
  exigir(ator, "update");
  if (!idOk(id) || !["rascunho", "aprovada", "recusada"].includes(para)) return false;
  const de = para === "rascunho" ? (["enviada", "recusada"] as const) : (["enviada"] as const);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const r = await tx
      .update(propostas)
      .set({ status: para, respondidaEm: para === "rascunho" ? null : new Date(), respostaNome: "", respostaComentario: "" })
      .where(and(eq(propostas.id, id), inArray(propostas.status, [...de])))
      .returning({ id: propostas.id });
    if (!r.length) throw new ErroRegra("A situação desta proposta mudou. Recarregue a página.");
    return true;
  });
}

/** Cadastra o cliente com os dados e os valores da proposta aprovada */
export async function virarCliente(ator: Ator, id: string) {
  exigir(ator, "update");
  const p = await obterProposta(ator, id);
  if (!p) return null;
  if (p.status !== "aprovada") throw new ErroRegra("A proposta ainda não foi aprovada.");
  if (p.clienteId) return p.clienteId;
  const c = await criarCliente(ator, {
    empresa: p.empresa, responsavel: p.contato, whatsapp: p.whatsapp, inicio: hojeSP(),
    valorMensal: totais(p.itens).mensal / 100, // Só o que é mensal: serviço pago uma vez não faz parte da mensalidade
    servicos: p.itens.filter((i) => i.mensal).map((i) => (i.qtd > 1 ? `${i.qtd}x ${i.nome}` : i.nome).slice(0, 80)).slice(0, 30),
  });
  await comOrganizacao(ator.organizationId, (tx) => tx.update(propostas).set({ clienteId: c.id }).where(eq(propostas.id, id)));
  return c.id;
}

// ------------------------------------------------------------------ catálogo de serviços

const servicoSchema = z.object({ nome: z.string().trim().min(2, "Escreva o nome do serviço").max(160), precoCentavos: centavos, mensal: z.boolean() });

export async function listarServicos(ator: Ator) {
  exigir(ator, "read");
  return comOrganizacao(ator.organizationId, (tx) =>
    tx.select({ id: servicos.id, nome: servicos.nome, precoCentavos: servicos.precoCentavos, mensal: servicos.mensal }).from(servicos).orderBy(asc(servicos.nome)));
}

export async function criarServico(ator: Ator, entrada: z.input<typeof servicoSchema>) {
  exigir(ator, "create");
  const d = servicoSchema.parse(entrada);
  return comOrganizacao(ator.organizationId, (tx) => tx.insert(servicos).values({ ...d, organizationId: ator.organizationId }).returning());
}

export async function excluirServico(ator: Ator, id: string) {
  exigir(ator, "update");
  if (!idOk(id)) return false;
  return comOrganizacao(ator.organizationId, async (tx) => (await tx.delete(servicos).where(eq(servicos.id, id)).returning({ id: servicos.id })).length > 0);
}

// ------------------------------------------------------------------ página pública do cliente

async function abrirLink(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [l] = await db.select().from(linksDocumento).where(and(eq(linksDocumento.token, token), eq(linksDocumento.tipo, "proposta"))).limit(1);
  return l ?? null;
}

export async function propostaDoCliente(token: string) {
  const link = await abrirLink(token);
  if (!link) return null;
  const agencia = await nomeDaAgencia(link.organizationId);
  const [p] = await comOrganizacao(link.organizationId, (tx) => tx.select().from(propostas).where(eq(propostas.id, link.alvoId)).limit(1));
  // Em rascunho a agência está mexendo: o link volta a abrir quando ela enviar de novo
  if (!p || p.status === "rascunho") return null;
  const documento: DocumentoProposta = {
    agencia, empresa: p.empresa, contato: p.contato, titulo: p.titulo, descricao: p.descricao, condicoes: p.condicoes, validade: p.validade, itens: p.itens,
  };
  return {
    documento, status: p.status, vencida: p.validade < hojeSP(), envio: p.enviadaEm?.toISOString() ?? "",
    respostaNome: p.respostaNome, respondidaEm: p.respondidaEm?.toISOString() ?? null,
  };
}

const respostaSchema = z.object({
  decisao: z.enum(["aprovada", "recusada"]),
  nome: z.string().trim().min(2, "Escreva o seu nome").max(120),
  comentario: z.string().trim().max(2000).default(""),
  // Momento do envio que o cliente está vendo: se a agência mudou depois, a resposta não vale
  envio: z.string(),
});

export async function responderProposta(token: string, entrada: z.input<typeof respostaSchema>) {
  const d = respostaSchema.parse(entrada);
  const link = await abrirLink(token);
  if (!link) throw new ErroRegra("Link inválido. Peça um novo para a agência.");
  return comOrganizacao(link.organizationId, async (tx) => {
    const [p] = await tx.select().from(propostas).where(eq(propostas.id, link.alvoId)).for("update").limit(1);
    if (!p || p.status === "rascunho" || p.enviadaEm?.toISOString() !== d.envio) throw new ErroRegra("A agência atualizou esta proposta. Recarregue a página para ver a versão atual.");
    if (p.status !== "enviada") throw new ErroRegra("Esta proposta já foi respondida.");
    if (p.validade < hojeSP()) throw new ErroRegra("A validade desta proposta terminou. Peça uma nova para a agência.");
    await tx.update(propostas).set({ status: d.decisao, respondidaEm: new Date(), respostaNome: d.nome, respostaComentario: d.comentario }).where(eq(propostas.id, p.id));
  });
}
