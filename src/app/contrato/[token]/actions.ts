"use server";

import { ZodError } from "zod";
import { ErroRegra } from "@/server/conteudos";
import { aceitarContrato, type AceiteEntrada } from "@/server/contratos";

// Ação pública: quem tem o link pode aceitar. A validação toda acontece em aceitarContrato.
export async function aceitarAction(token: string, dados: AceiteEntrada): Promise<{ erro?: string }> {
  try {
    await aceitarContrato(token, dados);
    return {};
  } catch (e) {
    if (e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os dados." };
    console.error(e);
    return { erro: "Não foi possível registrar. Tente novamente." };
  }
}
