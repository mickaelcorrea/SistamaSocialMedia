"use server";

import { ZodError } from "zod";
import { ErroRegra } from "@/server/conteudos";
import { responderProposta } from "@/server/propostas";

// Ação pública: quem tem o link pode responder. A validação toda acontece em responderProposta.
export async function responderAction(token: string, dados: { decisao: "aprovada" | "recusada"; nome: string; comentario: string; envio: string }): Promise<{ erro?: string }> {
  try {
    await responderProposta(token, dados);
    return {};
  } catch (e) {
    if (e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os dados." };
    console.error(e);
    return { erro: "Não foi possível registrar. Tente novamente." };
  }
}
