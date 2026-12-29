"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { obterContexto } from "@/server/contexto";
import { SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { CofreSemChave } from "@/server/cofre";
import { excluirAcesso, revelarSenha, salvarAcesso, type AcessoEntrada } from "@/server/acessos";

async function ator(): Promise<Ator> {
  const ctx = await obterContexto();
  return { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
}

function erroDe(e: unknown) {
  unstable_rethrow(e);
  if (e instanceof SemPermissao || e instanceof ErroRegra || e instanceof CofreSemChave) return e.message;
  if (e instanceof ZodError) return e.issues[0]?.message ?? "Confira os campos.";
  console.error(e);
  return "Não foi possível concluir. Tente novamente.";
}

export async function salvarAcessoAction(clienteId: string, id: string | null, dados: AcessoEntrada): Promise<{ erro?: string }> {
  try {
    if (!(await salvarAcesso(await ator(), clienteId, id, dados))) return { erro: "Acesso não encontrado." };
  } catch (e) {
    return { erro: erroDe(e) };
  }
  revalidatePath("/clientes/[id]", "page");
  return {};
}

export async function excluirAcessoAction(id: string): Promise<{ erro?: string }> {
  try {
    if (!(await excluirAcesso(await ator(), id))) return { erro: "Acesso não encontrado." };
  } catch (e) {
    return { erro: erroDe(e) };
  }
  revalidatePath("/clientes/[id]", "page");
  return {};
}

/** A senha só sai do servidor aqui, quando a pessoa clica em Mostrar ou Copiar */
export async function revelarSenhaAction(id: string): Promise<{ senha?: string; erro?: string }> {
  try {
    const senha = await revelarSenha(await ator(), id);
    return senha === null ? { erro: "Acesso não encontrado." } : { senha };
  } catch (e) {
    return { erro: erroDe(e) };
  }
}
