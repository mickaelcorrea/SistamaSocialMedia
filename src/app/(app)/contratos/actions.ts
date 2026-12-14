"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { EnvioContrato } from "@/lib/contrato";
import { SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { obterContexto } from "@/server/contexto";
import { atualizarContrato, criarContrato, enviarContrato, excluirContrato, mudarStatusContrato, type ContratoEntrada } from "@/server/contratos";

async function rodar<T>(fn: (a: Ator) => Promise<T>): Promise<{ erro: string; valor?: undefined } | { erro?: undefined; valor: NonNullable<T> }> {
  try {
    const ctx = await obterContexto();
    const valor = await fn({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel });
    if (!valor) return { erro: "Não encontramos este contrato. Ele pode ter sido excluído." };
    revalidatePath("/contratos");
    revalidatePath("/contratos/[id]", "page");
    revalidatePath("/dashboard");
    return { valor };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof SemPermissao || e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os campos." };
    console.error(e);
    return { erro: "Não foi possível concluir. Tente novamente." };
  }
}

/** Salva o rascunho e, se pedido, já envia. Devolve o id mesmo quando só o envio falha. */
export async function salvarContratoAction(id: string | null, dados: ContratoEntrada, enviar: boolean): Promise<{ erro?: string; id?: string; envio?: EnvioContrato }> {
  const r = await rodar((a) => (id ? atualizarContrato(a, id, dados) : criarContrato(a, dados)));
  if (!r.valor) return { erro: r.erro };
  const salvo = r.valor.id;
  if (!enviar) return { id: salvo };
  const e = await rodar((a) => enviarContrato(a, salvo));
  return { id: salvo, erro: e.erro && `O rascunho foi salvo, mas não foi enviado. ${e.erro}`, envio: e.valor };
}

export async function enviarContratoAction(id: string): Promise<{ erro?: string; envio?: EnvioContrato }> {
  const r = await rodar((a) => enviarContrato(a, id));
  return { erro: r.erro, envio: r.valor };
}

export async function mudarStatusContratoAction(id: string, para: "rascunho" | "assinado" | "encerrado"): Promise<{ erro?: string }> {
  return { erro: (await rodar((a) => mudarStatusContrato(a, id, para))).erro };
}

export async function excluirContratoAction(id: string): Promise<{ erro?: string }> {
  return { erro: (await rodar((a) => excluirContrato(a, id))).erro };
}
