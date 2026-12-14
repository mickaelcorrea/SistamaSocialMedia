"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { StatusTarefa } from "@/db/schema";
import { obterContexto } from "@/server/contexto";
import { SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { atualizarTarefa, criarTarefa, excluirTarefa, moverTarefa, type TarefaEntrada } from "@/server/tarefas";

type Resposta = { erro?: string };

async function rodar(fn: (a: Ator) => Promise<unknown>): Promise<Resposta> {
  try {
    const ctx = await obterContexto();
    const r = await fn({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel });
    if (!r) return { erro: "Tarefa não encontrada. Ela pode ter sido excluída." };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof SemPermissao || e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os campos." };
    console.error(e);
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
  revalidatePath("/tarefas");
  revalidatePath("/clientes/[id]", "page");
  return {};
}

export async function salvarTarefaAction(id: string | null, dados: TarefaEntrada) {
  return rodar((a) => (id ? atualizarTarefa(a, id, dados) : criarTarefa(a, dados)));
}

export async function moverTarefaAction(id: string, status: StatusTarefa) {
  return rodar((a) => moverTarefa(a, id, status));
}

export async function excluirTarefaAction(id: string) {
  return rodar((a) => excluirTarefa(a, id));
}
