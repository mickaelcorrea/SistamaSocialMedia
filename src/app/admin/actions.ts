"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { desfazerPagamento, excluirAgenciaVazia, registrarPagamento, salvarPlano, type PagamentoEntrada, type PlanoEntrada } from "@/server/assinaturas";
import { ErroRegra } from "@/server/conteudos";
import { exigirDono } from "@/server/contexto";

async function rodar(fn: () => Promise<void>): Promise<{ erro?: string }> {
  try {
    await exigirDono();
    await fn();
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os campos." };
    console.error(e);
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
  revalidatePath("/admin", "layout");
  return {};
}

export async function salvarPlanoAction(id: string, dados: PlanoEntrada) {
  return rodar(() => salvarPlano(id, dados));
}
export async function registrarPagamentoAction(id: string, dados: PagamentoEntrada) {
  return rodar(() => registrarPagamento(id, dados));
}
export async function desfazerPagamentoAction(id: string, pagamentoId: string) {
  return rodar(() => desfazerPagamento(id, pagamentoId));
}
export async function excluirAgenciaAction(id: string, nome: string) {
  return rodar(() => excluirAgenciaVazia(id, nome));
}
