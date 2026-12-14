"use server";

import { ZodError } from "zod";
import { decidirPeloLink, ErroRegra } from "@/server/conteudos";

export type ResultadoDecisao = { ok?: boolean; erro?: string } | undefined;

// Ação pública: quem tem o link pode decidir. Toda a validação (link válido, conteúdo do
// mesmo cliente, aguardando aprovação, versão certa) acontece em decidirPeloLink.
export async function decidir(token: string, _prev: ResultadoDecisao, f: FormData): Promise<ResultadoDecisao> {
  try {
    await decidirPeloLink(token, {
      conteudoId: String(f.get("conteudoId") ?? ""),
      versao: Number(f.get("versao")),
      decisao: String(f.get("decisao") ?? "") as "aprovado",
      nome: String(f.get("nome") ?? ""),
      comentario: String(f.get("comentario") ?? ""),
    });
  } catch (e) {
    if (e instanceof ErroRegra) return { erro: e.message };
    if (e instanceof ZodError) return { erro: e.issues[0]?.message ?? "Confira os dados." };
    console.error(e);
    return { erro: "Não foi possível registrar. Tente novamente." };
  }
  // Sem revalidar de propósito: a peça fica na tela com a confirmação.
  // Ao recarregar, ela aparece em "Revisados".
  return { ok: true };
}
