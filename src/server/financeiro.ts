import { and, asc, eq, gt, gte, isNull, lt, or, type SQL } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { clientes, lancamentos } from "@/db/schema";
import { comOrganizacao, type Tx } from "@/db/tenant";
import { CATEGORIAS, CATEGORIA_MENSALIDADE, DIA_PADRAO, diaNoMes, mesValido, somaMeses } from "@/lib/financeiro";
import { pode } from "@/lib/permissions";
import { SemPermissao, type Ator } from "./clientes";
import { ErroRegra } from "./conteudos";

export const lancamentoSchema = z
  .object({
    tipo: z.enum(["receita", "despesa"]),
    descricao: z.string().trim().min(2, "Escreva a descrição").max(160, "Use no máximo 160 caracteres na descrição"),
    categoria: z.string(),
    valor: z.number().positive("Informe o valor").max(1_000_000, "O valor máximo é R$ 1.000.000"),
    vencimento: z.iso.date("Informe a data de vencimento"),
    pagoEm: z.union([z.literal(""), z.iso.date("Data de pagamento inválida")]).default(""),
    clienteId: z.union([z.literal(""), z.uuid()]).default(""),
    permuta: z.boolean().default(false),
    permutaDescricao: z.string().trim().max(300, "Use no máximo 300 caracteres na permuta").default(""),
    // Só na criação: quantos meses seguidos lançar
    repetir: z.number().int().min(1).max(24).default(1),
  })
  .refine((d) => (CATEGORIAS[d.tipo] as readonly string[]).includes(d.categoria), "Escolha a categoria");
export type LancamentoEntrada = z.input<typeof lancamentoSchema>;

function exigir(ator: Ator, acao: "read" | "create" | "update" | "delete") {
  if (!pode(ator.papel, "financeiro", acao)) throw new SemPermissao();
}
const idOk = (id: string) => z.uuid().safeParse(id).success;

function exigirMes(mes: string) {
  if (!mesValido(mes)) throw new ErroRegra("Mês inválido.");
}

function paraBanco(d: z.output<typeof lancamentoSchema>) {
  return {
    tipo: d.tipo, descricao: d.descricao, categoria: d.categoria, valorCentavos: Math.round(d.valor * 100),
    vencimento: d.vencimento, pagoEm: d.pagoEm || null, clienteId: d.clienteId || null,
    permuta: d.permuta, permutaDescricao: d.permuta ? d.permutaDescricao : "",
  };
}

const buscar = (tx: Tx, onde: SQL | undefined) =>
  tx
    .select({
      id: lancamentos.id, tipo: lancamentos.tipo, descricao: lancamentos.descricao, categoria: lancamentos.categoria,
      valorCentavos: lancamentos.valorCentavos, vencimento: lancamentos.vencimento, pagoEm: lancamentos.pagoEm,
      serie: lancamentos.serie, clienteId: lancamentos.clienteId, clienteNome: clientes.empresa,
      permuta: lancamentos.permuta, permutaDescricao: lancamentos.permutaDescricao,
    })
    .from(lancamentos)
    .leftJoin(clientes, eq(clientes.id, lancamentos.clienteId))
    .where(onde)
    .orderBy(asc(lancamentos.vencimento), asc(lancamentos.createdAt));

/** Lançamentos que vencem no mês e, à parte, o que ficou em aberto de meses anteriores */
export async function listarLancamentos(ator: Ator, mes: string, hoje: string) {
  exigir(ator, "read");
  exigirMes(mes);
  const inicio = `${mes}-01`;
  return comOrganizacao(ator.organizationId, async (tx) => ({
    doMes: await buscar(tx, and(gte(lancamentos.vencimento, inicio), lt(lancamentos.vencimento, `${somaMeses(mes, 1)}-01`))),
    anteriores: await buscar(tx, and(isNull(lancamentos.pagoEm), lt(lancamentos.vencimento, inicio), lt(lancamentos.vencimento, hoje))),
  }));
}

async function pendentes(tx: Tx, mes: string) {
  const ativos = await tx
    .select({
      id: clientes.id, empresa: clientes.empresa, valorCentavos: clientes.valorMensalCentavos, dia: clientes.vencimentoDia,
      permuta: clientes.permuta, permutaDescricao: clientes.permutaDescricao,
    })
    .from(clientes)
    .where(and(
      eq(clientes.status, "ativo"),
      gt(clientes.valorMensalCentavos, 0),
      or(isNull(clientes.inicio), lt(clientes.inicio, `${somaMeses(mes, 1)}-01`)),
    ))
    .orderBy(asc(clientes.empresa));
  const feitas = await tx.select({ clienteId: lancamentos.clienteId }).from(lancamentos).where(eq(lancamentos.mensalidadeMes, mes));
  const ja = new Set(feitas.map((f) => f.clienteId));
  return ativos.filter((c) => !ja.has(c.id));
}

/** Clientes ativos que ainda não têm a mensalidade lançada neste mês */
export async function mensalidadesPendentes(ator: Ator, mes: string) {
  exigir(ator, "read");
  exigirMes(mes);
  return comOrganizacao(ator.organizationId, (tx) => pendentes(tx, mes));
}

/** Lança as mensalidades que faltam. O banco impede duas do mesmo cliente no mesmo mês. */
export async function lancarMensalidades(ator: Ator, mes: string) {
  exigir(ator, "create");
  exigirMes(mes);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const faltam = await pendentes(tx, mes);
    if (!faltam.length) return 0;
    const [a, m] = mes.split("-");
    const criadas = await tx
      .insert(lancamentos)
      .values(faltam.map((c) => ({
        organizationId: ator.organizationId, clienteId: c.id, tipo: "receita" as const, categoria: CATEGORIA_MENSALIDADE,
        descricao: `${c.permuta ? "Permuta" : "Mensalidade"} ${m}/${a} · ${c.empresa}`.slice(0, 160), valorCentavos: c.valorCentavos,
        vencimento: diaNoMes(mes, c.dia ?? DIA_PADRAO), mensalidadeMes: mes, criadoPor: ator.userId,
        permuta: c.permuta, permutaDescricao: c.permutaDescricao,
      })))
      .onConflictDoNothing()
      .returning({ id: lancamentos.id });
    return criadas.length;
  });
}

export async function criarLancamento(ator: Ator, entrada: LancamentoEntrada) {
  exigir(ator, "create");
  const d = lancamentoSchema.parse(entrada);
  const base = paraBanco(d);
  const mes = d.vencimento.slice(0, 7);
  const dia = Number(d.vencimento.slice(8));
  const serie = d.repetir > 1 ? randomUUID() : null;
  return comOrganizacao(ator.organizationId, (tx) =>
    tx
      .insert(lancamentos)
      .values(Array.from({ length: d.repetir }, (_, i) => ({
        ...base, organizationId: ator.organizationId, criadoPor: ator.userId, serie,
        vencimento: diaNoMes(somaMeses(mes, i), dia),
        // O pagamento informado é só o do primeiro mês
        pagoEm: i === 0 ? base.pagoEm : null,
      })))
      .returning({ id: lancamentos.id }),
  );
}

export async function atualizarLancamento(ator: Ator, id: string, entrada: LancamentoEntrada) {
  exigir(ator, "update");
  if (!idOk(id)) return false;
  const d = paraBanco(lancamentoSchema.parse(entrada));
  return comOrganizacao(ator.organizationId, async (tx) => (await tx.update(lancamentos).set(d).where(eq(lancamentos.id, id)).returning({ id: lancamentos.id })).length > 0);
}

/** pagoEm vazio desfaz o pagamento */
export async function marcarPagamento(ator: Ator, id: string, pagoEm: string | null) {
  exigir(ator, "update");
  if (!idOk(id) || (pagoEm !== null && !z.iso.date().safeParse(pagoEm).success)) return false;
  return comOrganizacao(ator.organizationId, async (tx) => (await tx.update(lancamentos).set({ pagoEm }).where(eq(lancamentos.id, id)).returning({ id: lancamentos.id })).length > 0);
}

/** Com `seguintes`, apaga também os próximos da repetição que ainda não foram pagos */
export async function excluirLancamento(ator: Ator, id: string, seguintes = false) {
  exigir(ator, "delete");
  if (!idOk(id)) return false;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [l] = await tx.delete(lancamentos).where(eq(lancamentos.id, id)).returning({ serie: lancamentos.serie, vencimento: lancamentos.vencimento });
    if (!l) return false;
    if (seguintes && l.serie)
      await tx.delete(lancamentos).where(and(eq(lancamentos.serie, l.serie), gt(lancamentos.vencimento, l.vencimento), isNull(lancamentos.pagoEm)));
    return true;
  });
}
