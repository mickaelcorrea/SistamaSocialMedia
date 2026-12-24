import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assinaturas, clientes, lancamentos, organization, pagamentosAssinatura, propostas, session } from "@/db/schema";
import { CICLOS, IDS_PLANO } from "@/lib/planos";
import { ErroRegra } from "./conteudos";

// Só o dono do sistema grava aqui: quem chama precisa ter passado por ehDono.

const VALOR = z.number().int().min(0, "Confira o valor").max(100_000_000, "Confira o valor");
const planoSchema = z.object({
  plano: z.enum(IDS_PLANO, "Escolha o plano"),
  ciclo: z.enum(CICLOS, "Escolha mensal ou anual"),
  valorCentavos: VALOR,
  cancelada: z.boolean(),
});
export type PlanoEntrada = z.input<typeof planoSchema>;

const pagamentoSchema = z
  .object({
    valorCentavos: VALOR.min(1, "Escreva o valor recebido"),
    pagoEm: z.iso.date("Confira a data do pagamento"),
    ate: z.iso.date("Confira até quando fica pago"),
  })
  .refine((p) => p.ate >= p.pagoEm, "O novo vencimento precisa ser depois do pagamento.");
export type PagamentoEntrada = z.input<typeof pagamentoSchema>;

const idValido = (id: string) => {
  if (!z.uuid().safeParse(id).success) throw new ErroRegra("Agência não encontrada.");
  return id;
};

export async function assinaturaDe(organizationId: string) {
  const [a] = await db.select().from(assinaturas).where(eq(assinaturas.organizationId, organizationId)).limit(1);
  return a ?? null;
}

export function pagamentosDe(organizationId: string) {
  return db.select().from(pagamentosAssinatura).where(eq(pagamentosAssinatura.organizationId, organizationId)).orderBy(desc(pagamentosAssinatura.createdAt));
}

export async function salvarPlano(organizationId: string, entrada: PlanoEntrada) {
  const d = planoSchema.parse(entrada);
  const [o] = await db.select({ id: organization.id }).from(organization).where(eq(organization.id, idValido(organizationId))).limit(1);
  if (!o) throw new ErroRegra("Agência não encontrada.");
  await db.insert(assinaturas).values({ organizationId, ...d }).onConflictDoUpdate({ target: assinaturas.organizationId, set: { ...d, updatedAt: new Date() } });
}

export async function registrarPagamento(organizationId: string, entrada: PagamentoEntrada) {
  const d = pagamentoSchema.parse(entrada);
  await db.transaction(async (tx) => {
    // Trava a linha: dois cliques seguidos não podem somar dois períodos por engano
    const [a] = await tx.select().from(assinaturas).where(eq(assinaturas.organizationId, idValido(organizationId))).for("update").limit(1);
    if (!a) throw new ErroRegra("Defina o plano antes de registrar o pagamento.");
    if (a.pagoAte && d.ate <= a.pagoAte) throw new ErroRegra("O novo vencimento precisa ser depois do atual.");
    await tx.insert(pagamentosAssinatura).values({ organizationId, ...d, ateAnterior: a.pagoAte });
    await tx.update(assinaturas).set({ pagoAte: d.ate }).where(eq(assinaturas.organizationId, organizationId));
  });
}

/** Desfaz só o pagamento mais recente, devolvendo o vencimento anterior */
export async function desfazerPagamento(organizationId: string, pagamentoId: string) {
  await db.transaction(async (tx) => {
    await tx.select().from(assinaturas).where(eq(assinaturas.organizationId, idValido(organizationId))).for("update");
    const [ultimo] = await tx
      .select()
      .from(pagamentosAssinatura)
      .where(eq(pagamentosAssinatura.organizationId, organizationId))
      .orderBy(desc(pagamentosAssinatura.createdAt))
      .limit(1);
    if (!ultimo || ultimo.id !== pagamentoId) throw new ErroRegra("Só dá para desfazer o pagamento mais recente. Atualize a página.");
    await tx.delete(pagamentosAssinatura).where(eq(pagamentosAssinatura.id, ultimo.id));
    await tx.update(assinaturas).set({ pagoAte: ultimo.ateAnterior }).where(eq(assinaturas.organizationId, organizationId));
  });
}

/**
 * Exclui uma agência de teste. Só aceita agência vazia: um engano aqui nunca pode apagar
 * o trabalho de um cliente, e os arquivos dele no R2 ficariam órfãos.
 */
export async function excluirAgenciaVazia(organizationId: string, nomeDigitado: string) {
  await db.transaction(async (tx) => {
    // A trava impede cadastrar um cliente entre a contagem e a exclusão
    const [o] = await tx.select({ nome: organization.name }).from(organization).where(eq(organization.id, idValido(organizationId))).for("update").limit(1);
    if (!o) throw new ErroRegra("Agência não encontrada.");
    if (nomeDigitado.trim() !== o.nome.trim()) throw new ErroRegra("O nome digitado não é igual ao da agência.");
    await tx.execute(sql`SET LOCAL ROLE pauta_app`);
    await tx.execute(sql`SELECT set_config('app.org_id', ${organizationId}, true)`);
    const total = (await tx.$count(clientes)) + (await tx.$count(propostas)) + (await tx.$count(lancamentos));
    await tx.execute(sql`RESET ROLE`);
    if (total > 0 || (await tx.$count(pagamentosAssinatura, eq(pagamentosAssinatura.organizationId, organizationId))) > 0)
      throw new ErroRegra("Só dá para excluir uma agência vazia. Esta tem clientes, propostas, lançamentos ou pagamentos.");
    await tx.update(session).set({ activeOrganizationId: null }).where(eq(session.activeOrganizationId, organizationId));
    await tx.delete(organization).where(eq(organization.id, organizationId));
  });
}
