import { and, asc, eq, gt, ne, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { PRIORIDADES, STATUS_TAREFA, clientes, tarefas, type StatusTarefa } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { pode } from "@/lib/permissions";
import { SemPermissao, type Ator } from "./clientes";
import { ErroRegra } from "./conteudos";
import { listarMembros } from "./membros";

export const tarefaSchema = z.object({
  titulo: z.string().trim().min(2, "Escreva o que precisa ser feito").max(200, "Use no máximo 200 caracteres no título"),
  detalhes: z.string().trim().max(2000, "Use no máximo 2000 caracteres nos detalhes").default(""),
  clienteId: z.union([z.literal(""), z.uuid()]).default(""),
  responsavelId: z.union([z.literal(""), z.uuid()]).default(""),
  prazo: z.union([z.literal(""), z.iso.date("Data inválida")]).default(""),
  prioridade: z.enum(PRIORIDADES).default("media"),
});
export type TarefaEntrada = z.input<typeof tarefaSchema>;

function exigir(ator: Ator, acao: "read" | "create" | "update" | "delete") {
  if (!pode(ator.papel, "tarefa", acao)) throw new SemPermissao();
}

async function paraBanco(ator: Ator, entrada: TarefaEntrada) {
  const d = tarefaSchema.parse(entrada);
  // O responsável precisa ser da equipe
  if (d.responsavelId && !(await listarMembros(ator.organizationId)).some((m) => m.id === d.responsavelId))
    throw new ErroRegra("Escolha um responsável da sua equipe.");
  return { ...d, clienteId: d.clienteId || null, responsavelId: d.responsavelId || null, prazo: d.prazo || null };
}

/** Tudo o que está em aberto e o que foi feito nos últimos 30 dias */
export async function listarTarefas(ator: Ator, f: { clienteId?: string } = {}) {
  exigir(ator, "read");
  return comOrganizacao(ator.organizationId, async (tx) => {
    const conds: SQL[] = [or(ne(tarefas.status, "feito"), gt(tarefas.updatedAt, new Date(Date.now() - 30 * 86_400_000)))!];
    if (f.clienteId) conds.push(eq(tarefas.clienteId, f.clienteId));
    const linhas = await tx
      .select({ t: tarefas, clienteNome: clientes.empresa })
      .from(tarefas)
      .leftJoin(clientes, eq(clientes.id, tarefas.clienteId))
      .where(and(...conds))
      .orderBy(asc(tarefas.prazo), asc(tarefas.createdAt));
    return linhas.map((l) => ({ ...l.t, clienteNome: l.clienteNome }));
  });
}

export async function criarTarefa(ator: Ator, entrada: TarefaEntrada) {
  exigir(ator, "create");
  const d = await paraBanco(ator, entrada);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [t] = await tx.insert(tarefas).values({ ...d, organizationId: ator.organizationId, criadoPor: ator.userId }).returning();
    return t;
  });
}

export async function atualizarTarefa(ator: Ator, id: string, entrada: TarefaEntrada) {
  exigir(ator, "update");
  if (!z.uuid().safeParse(id).success) return null;
  const d = await paraBanco(ator, entrada);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [t] = await tx.update(tarefas).set(d).where(eq(tarefas.id, id)).returning();
    return t ?? null;
  });
}

export async function moverTarefa(ator: Ator, id: string, status: StatusTarefa) {
  exigir(ator, "update");
  if (!z.uuid().safeParse(id).success || !STATUS_TAREFA.includes(status)) return null;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [t] = await tx.update(tarefas).set({ status }).where(eq(tarefas.id, id)).returning();
    return t ?? null;
  });
}

export async function excluirTarefa(ator: Ator, id: string) {
  exigir(ator, "delete");
  if (!z.uuid().safeParse(id).success) return false;
  return comOrganizacao(ator.organizationId, async (tx) => (await tx.delete(tarefas).where(eq(tarefas.id, id)).returning({ id: tarefas.id })).length > 0);
}
