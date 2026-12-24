"use server";

import { ZodError } from "zod";
import { criarAcessoDoDono, type AcessoEntrada } from "@/server/acesso-dono";
import { ErroRegra } from "@/server/conteudos";

export async function criarAcessoAction(dados: AcessoEntrada): Promise<{ erro?: string }> {
  try {
    await criarAcessoDoDono(dados);
    return {};
  } catch (e) {
    if (e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os campos." };
    console.error(e);
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
}
