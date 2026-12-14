import { and, asc, eq, gte, lt, lte } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import { clientes, conteudos, linksDocumento, metricas, organization } from "@/db/schema";
import { comOrganizacao, type Tx } from "@/db/tenant";
import { mesValido, somaMeses } from "@/lib/financeiro";
import { pode } from "@/lib/permissions";
import type { EnvioRelatorio, Numeros, Relatorio } from "@/lib/relatorio";
import { SemPermissao, type Ator } from "./clientes";
import { ErroRegra } from "./conteudos";

const numero = z.number().int().min(0).max(2_000_000_000, "Confira os números: algum está grande demais").nullable();
const metricasSchema = z.object({
  seguidores: numero, alcance: numero, interacoes: numero, visitasPerfil: numero, cliquesLink: numero,
  analise: z.string().trim().max(5000, "Use no máximo 5000 caracteres na análise"),
});
export type MetricasEntrada = z.input<typeof metricasSchema>;

function exigir(ator: Ator, acao: "read" | "update") {
  if (!pode(ator.papel, "relatorio", acao)) throw new SemPermissao();
}

const soNumeros = (m: Numeros): Numeros => ({
  seguidores: m.seguidores, alcance: m.alcance, interacoes: m.interacoes, visitasPerfil: m.visitasPerfil, cliquesLink: m.cliquesLink,
});

const nomeDaAgencia = async (organizationId: string) =>
  (await db.select({ nome: organization.name }).from(organization).where(eq(organization.id, organizationId)).limit(1))[0]?.nome ?? "";

async function montar(tx: Tx, agencia: string, clienteId: string, mes: string): Promise<Relatorio | null> {
  const [cli] = await tx.select({ empresa: clientes.empresa }).from(clientes).where(eq(clientes.id, clienteId)).limit(1);
  if (!cli) return null;
  const linhas = await tx
    .select()
    .from(metricas)
    .where(and(eq(metricas.clienteId, clienteId), gte(metricas.mes, somaMeses(mes, -5)), lte(metricas.mes, mes)))
    .orderBy(asc(metricas.mes));
  const publicados = await tx
    .select({ titulo: conteudos.titulo, formato: conteudos.formato, canal: conteudos.canal, data: conteudos.data })
    .from(conteudos)
    .where(and(eq(conteudos.clienteId, clienteId), eq(conteudos.status, "publicado"), gte(conteudos.data, `${mes}-01`), lt(conteudos.data, `${somaMeses(mes, 1)}-01`)))
    .orderBy(asc(conteudos.data));
  const atual = linhas.find((l) => l.mes === mes);
  const anterior = linhas.find((l) => l.mes === somaMeses(mes, -1));
  return {
    agencia, empresa: cli.empresa, mes,
    atual: atual ? soNumeros(atual) : { seguidores: null, alcance: null, interacoes: null, visitasPerfil: null, cliquesLink: null },
    anterior: anterior ? soNumeros(anterior) : null,
    historico: linhas.flatMap((l) => (l.seguidores === null ? [] : [{ mes: l.mes, seguidores: l.seguidores }])),
    publicados: publicados.map((p) => ({ ...p, data: p.data! })),
    analise: atual?.analise ?? "",
  };
}

export async function obterRelatorio(ator: Ator, clienteId: string, mes: string) {
  exigir(ator, "read");
  if (!z.uuid().safeParse(clienteId).success || !mesValido(mes)) return null;
  const agencia = await nomeDaAgencia(ator.organizationId);
  return comOrganizacao(ator.organizationId, (tx) => montar(tx, agencia, clienteId, mes));
}

async function gravar(ator: Ator, clienteId: string, mes: string, entrada: MetricasEntrada) {
  exigir(ator, "update");
  if (!z.uuid().safeParse(clienteId).success || !mesValido(mes)) throw new ErroRegra("Escolha o cliente e o mês.");
  const d = metricasSchema.parse(entrada);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [cli] = await tx.select().from(clientes).where(eq(clientes.id, clienteId)).limit(1);
    if (!cli) throw new ErroRegra("Cliente não encontrado.");
    const [m] = await tx
      .insert(metricas)
      .values({ ...d, organizationId: ator.organizationId, clienteId, mes, criadoPor: ator.userId })
      .onConflictDoUpdate({ target: [metricas.clienteId, metricas.mes], set: { ...d, updatedAt: new Date() } })
      .returning();
    return { id: m.id, cli };
  });
}

export async function salvarMetricas(ator: Ator, clienteId: string, mes: string, entrada: MetricasEntrada) {
  await gravar(ator, clienteId, mes, entrada);
  return true;
}

/** Salva e devolve o que a mensagem do WhatsApp precisa. O link de cada mês é sempre o mesmo. */
export async function enviarRelatorio(ator: Ator, clienteId: string, mes: string, entrada: MetricasEntrada): Promise<EnvioRelatorio> {
  const { id, cli } = await gravar(ator, clienteId, mes, entrada);
  const agencia = await nomeDaAgencia(ator.organizationId);
  // links_documento não tem RLS: gravar() já garante que o relatório é desta organização
  const [link] = await comOrganizacao(ator.organizationId, (tx) =>
    tx
      .insert(linksDocumento)
      .values({ organizationId: ator.organizationId, tipo: "relatorio", alvoId: id, token: randomBytes(24).toString("base64url") })
      .onConflictDoUpdate({ target: linksDocumento.alvoId, set: { tipo: "relatorio" } })
      .returning());
  return { token: link.token, telefone: cli.whatsapp, empresa: cli.empresa, contato: cli.responsavel, agencia, mes };
}

// Página pública do cliente
export async function relatorioDoCliente(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [link] = await db.select().from(linksDocumento).where(and(eq(linksDocumento.token, token), eq(linksDocumento.tipo, "relatorio"))).limit(1);
  if (!link) return null;
  const agencia = await nomeDaAgencia(link.organizationId);
  return comOrganizacao(link.organizationId, async (tx) => {
    const [m] = await tx.select({ clienteId: metricas.clienteId, mes: metricas.mes }).from(metricas).where(eq(metricas.id, link.alvoId)).limit(1);
    return m ? montar(tx, agencia, m.clienteId, m.mes) : null;
  });
}
