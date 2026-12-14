"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { Pasta } from "@/lib/arquivo-ui";
import { baixarArquivo, excluirArquivo, prepararArquivos, registrarArquivos } from "@/server/biblioteca";
import { SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { obterContexto } from "@/server/contexto";

async function rodar<T>(fn: (a: Ator) => Promise<T>): Promise<{ erro: string; valor?: undefined } | { erro?: undefined; valor: T }> {
  try {
    const ctx = await obterContexto();
    return { valor: await fn({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel }) };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof SemPermissao || e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: "Confira os arquivos escolhidos." };
    console.error(e);
    return { erro: "Não foi possível concluir. Tente novamente." };
  }
}

function revalidar() {
  revalidatePath("/biblioteca");
  revalidatePath("/clientes/[id]", "page");
  revalidatePath("/contratos/[id]", "page");
}

export async function prepararArquivosAction(clienteId: string, lista: { nome: string; tamanho: number }[]) {
  return rodar((a) => prepararArquivos(a, clienteId, lista));
}

export async function registrarArquivosAction(clienteId: string, lista: { chave: string; nome: string; pasta: Pasta }[]): Promise<{ erro?: string }> {
  const r = await rodar((a) => registrarArquivos(a, clienteId, lista));
  if (!r.erro) revalidar();
  return { erro: r.erro };
}

export async function baixarArquivoAction(id: string): Promise<{ erro?: string; url?: string }> {
  const r = await rodar((a) => baixarArquivo(a, id));
  if (r.erro) return { erro: r.erro };
  return r.valor ? { url: r.valor } : { erro: "Arquivo não encontrado." };
}

export async function excluirArquivoAction(id: string): Promise<{ erro?: string }> {
  const r = await rodar((a) => excluirArquivo(a, id));
  if (r.erro) return { erro: r.erro };
  revalidar();
  return r.valor ? {} : { erro: "Arquivo não encontrado." };
}
