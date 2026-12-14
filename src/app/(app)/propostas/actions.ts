"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { EnvioProposta } from "@/lib/proposta";
import { SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { obterContexto } from "@/server/contexto";
import {
  atualizarProposta, criarProposta, criarServico, enviarProposta, excluirProposta, excluirServico, mudarStatusProposta, virarCliente, type PropostaEntrada,
} from "@/server/propostas";

async function rodar<T>(fn: (a: Ator) => Promise<T>): Promise<{ erro: string; valor?: undefined } | { erro?: undefined; valor: NonNullable<T> }> {
  try {
    const ctx = await obterContexto();
    const valor = await fn({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel });
    if (!valor) return { erro: "Não encontramos este registro. Ele pode ter sido excluído." };
    revalidatePath("/propostas");
    revalidatePath("/propostas/[id]", "page");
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
export async function salvarPropostaAction(id: string | null, dados: PropostaEntrada, enviar: boolean): Promise<{ erro?: string; id?: string; envio?: EnvioProposta }> {
  const r = await rodar((a) => (id ? atualizarProposta(a, id, dados) : criarProposta(a, dados)));
  if (!r.valor) return { erro: r.erro };
  const salvo = r.valor.id;
  if (!enviar) return { id: salvo };
  const e = await rodar((a) => enviarProposta(a, salvo));
  return { id: salvo, erro: e.erro, envio: e.valor };
}

export async function enviarPropostaAction(id: string): Promise<{ erro?: string; envio?: EnvioProposta }> {
  const r = await rodar((a) => enviarProposta(a, id));
  return { erro: r.erro, envio: r.valor };
}

export async function mudarStatusPropostaAction(id: string, para: "rascunho" | "aprovada" | "recusada"): Promise<{ erro?: string }> {
  return { erro: (await rodar((a) => mudarStatusProposta(a, id, para))).erro };
}

export async function excluirPropostaAction(id: string): Promise<{ erro?: string }> {
  return { erro: (await rodar((a) => excluirProposta(a, id))).erro };
}

export async function virarClienteAction(id: string): Promise<{ erro?: string; clienteId?: string }> {
  const r = await rodar((a) => virarCliente(a, id));
  if (r.valor) revalidatePath("/clientes");
  return { erro: r.erro, clienteId: r.valor };
}

export async function criarServicoAction(dados: { nome: string; precoCentavos: number; mensal: boolean }): Promise<{ erro?: string }> {
  return { erro: (await rodar((a) => criarServico(a, dados))).erro };
}

export async function excluirServicoAction(id: string): Promise<{ erro?: string }> {
  return { erro: (await rodar((a) => excluirServico(a, id))).erro };
}
