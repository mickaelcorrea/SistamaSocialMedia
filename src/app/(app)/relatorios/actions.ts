"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { EnvioRelatorio } from "@/lib/relatorio";
import { SemPermissao } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { obterContexto } from "@/server/contexto";
import { enviarRelatorio, salvarMetricas, type MetricasEntrada } from "@/server/relatorios";

export async function salvarRelatorioAction(clienteId: string, mes: string, dados: MetricasEntrada, enviar: boolean): Promise<{ erro?: string; envio?: EnvioRelatorio }> {
  try {
    const ctx = await obterContexto();
    const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
    const envio = enviar ? await enviarRelatorio(ator, clienteId, mes, dados) : undefined;
    if (!enviar) await salvarMetricas(ator, clienteId, mes, dados);
    revalidatePath("/relatorios");
    return { envio };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof SemPermissao || e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os campos." };
    console.error(e);
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
}
