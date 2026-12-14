"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { hojeSP } from "@/lib/conteudo-ui";
import { SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { obterContexto } from "@/server/contexto";
import {
  atualizarLancamento, criarLancamento, excluirLancamento, lancarMensalidades, marcarPagamento, type LancamentoEntrada,
} from "@/server/financeiro";

async function rodar(fn: (a: Ator) => Promise<unknown>): Promise<{ erro?: string }> {
  try {
    const ctx = await obterContexto();
    const r = await fn({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel });
    if (r === false) return { erro: "Lançamento não encontrado. Ele pode ter sido excluído." };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof SemPermissao || e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os campos." };
    console.error(e);
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
  revalidatePath("/financeiro");
  return {};
}

export async function salvarLancamentoAction(id: string | null, dados: LancamentoEntrada) {
  return rodar((a) => (id ? atualizarLancamento(a, id, dados) : criarLancamento(a, dados)));
}

export async function marcarPagamentoAction(id: string, pago: boolean) {
  return rodar((a) => marcarPagamento(a, id, pago ? hojeSP() : null));
}

export async function excluirLancamentoAction(id: string, seguintes: boolean) {
  return rodar((a) => excluirLancamento(a, id, seguintes));
}

export async function lancarMensalidadesAction(mes: string) {
  return rodar((a) => lancarMensalidades(a, mes));
}
