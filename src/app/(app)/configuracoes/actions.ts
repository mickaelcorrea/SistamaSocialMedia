"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { atualizarAgencia, type AgenciaEntrada } from "@/server/agencia";
import { SemPermissao } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { obterContexto } from "@/server/contexto";

export async function salvarAgenciaAction(dados: AgenciaEntrada): Promise<{ erro?: string }> {
  try {
    const ctx = await obterContexto();
    await atualizarAgencia({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel }, dados);
    // O nome aparece no menu, em todas as telas
    revalidatePath("/", "layout");
    return {};
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof SemPermissao || e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os campos." };
    console.error(e);
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
}
