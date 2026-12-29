"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { obterContexto } from "@/server/contexto";
import { SemPermissao } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { salvarBio, type BioEntrada } from "@/server/bios";

export async function salvarBioAction(clienteId: string, dados: BioEntrada, enviar: boolean): Promise<{ erro?: string }> {
  try {
    const ctx = await obterContexto();
    const r = await salvarBio({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel }, clienteId, dados, enviar);
    if (!r) return { erro: "Cliente não encontrado." };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof SemPermissao || e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os campos." };
    console.error(e);
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
  revalidatePath("/clientes/[id]", "page");
  return {};
}
