"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { obterContexto } from "@/server/contexto";
import { SemPermissao, type Ator } from "@/server/clientes";
import {
  alternarChecklist, anexarMidias, atualizarConteudo, comentarInterno, criarConteudo, criarLink, dadosParaEnvio, enviarParaAprovacao, ErroRegra,
  excluirConteudo, mudarStatus, prepararEnvio, reagendarConteudo, removerMidia, revogarLink, type ConteudoEntrada,
} from "@/server/conteudos";
import type { StatusConteudo } from "@/db/schema";
import type { DadosEnvio } from "@/lib/whatsapp";

export type Resultado =
  | { erro?: string; campos?: Record<string, string>; aviso?: string; envio?: DadosEnvio; criado?: string }
  | undefined;

async function ator(): Promise<Ator> {
  const ctx = await obterContexto();
  return { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
}

function erro(e: unknown): Resultado {
  unstable_rethrow(e); // o redirecionamento para o login também chega aqui
  if (e instanceof SemPermissao || e instanceof ErroRegra) return { erro: e.message };
  if (e instanceof ZodError) {
    const campos: Record<string, string> = {};
    for (const i of e.issues) campos[String(i.path[0])] ??= i.message;
    return { erro: "Confira os campos destacados.", campos };
  }
  console.error(e);
  return { erro: "Não foi possível concluir. Tente novamente." };
}

function revalidar(id?: string) {
  revalidatePath("/conteudos");
  revalidatePath("/calendario");
  revalidatePath("/aprovacoes");
  if (id) revalidatePath(`/conteudos/${id}`);
}

function lerFormulario(f: FormData): ConteudoEntrada {
  const itens = f.getAll("checklistItem").map(String);
  const feitos = new Set(f.getAll("checklistFeito").map(String));
  return {
    clienteId: String(f.get("clienteId") ?? ""),
    titulo: String(f.get("titulo") ?? ""),
    formato: String(f.get("formato") ?? "Post") as ConteudoEntrada["formato"],
    canal: String(f.get("canal") ?? "instagram") as ConteudoEntrada["canal"],
    data: String(f.get("data") ?? ""),
    hora: String(f.get("hora") ?? ""),
    pilar: String(f.get("pilar") ?? ""),
    funil: String(f.get("funil") ?? "Topo") as "Topo",
    legenda: String(f.get("legenda") ?? ""),
    hashtags: String(f.get("hashtags") ?? ""),
    cta: String(f.get("cta") ?? ""),
    responsavelId: String(f.get("responsavelId") ?? ""),
    checklist: itens
      .map((item, i) => ({ item: item.trim(), feito: feitos.has(String(i)) }))
      .filter((x) => x.item),
  };
}

export async function salvarConteudo(id: string | null, _prev: Resultado, f: FormData): Promise<Resultado> {
  let aviso: string | undefined;
  try {
    const a = await ator();
    const dados = lerFormulario(f);
    if (id) {
      const r = await atualizarConteudo(a, id, dados);
      if (!r) return { erro: "Conteúdo não encontrado." };
      if (r.reenviado) aviso = `Versão ${r.conteudo.versao} criada e enviada de novo para aprovação do cliente.`;
    } else {
      const novo = await criarConteudo(a, { ...dados, status: (String(f.get("status") || "ideia") as StatusConteudo) });
      revalidar();
      // A tela ainda vai enviar os arquivos e, se for o caso, mandar para aprovação
      return { criado: novo.id };
    }
  } catch (e) {
    return erro(e);
  }
  revalidar(id ?? undefined);
  return { aviso: aviso ?? "Alterações salvas." };
}

const ENVIADO = "Enviado para aprovação. Ele já está em Aprovações.";

/** Os dados da mensagem. Quem não pode gerar link envia para aprovação do mesmo jeito. */
async function envioDe(a: Ator, id: string): Promise<DadosEnvio | undefined> {
  try {
    return (await dadosParaEnvio(a, id)) ?? undefined;
  } catch (e) {
    if (!(e instanceof SemPermissao)) console.error(e);
    return undefined;
  }
}

export async function mudarStatusAction(id: string, status: StatusConteudo): Promise<Resultado> {
  let envio: DadosEnvio | undefined;
  try {
    const a = await ator();
    if (!(await mudarStatus(a, id, status))) return { erro: "Conteúdo não encontrado." };
    if (status === "aguardando") envio = await envioDe(a, id);
  } catch (e) {
    return erro(e);
  }
  revalidar(id);
  if (status === "aguardando") return { aviso: ENVIADO, envio };
  if (status === "aprovado") return { aviso: "Marcado como aprovado pela equipe. Para o cliente aprovar pelo link, use “Aguardando aprovação”." };
}

export async function enviarAction(id: string): Promise<Resultado> {
  let envio: DadosEnvio | undefined;
  try {
    const a = await ator();
    if (!(await enviarParaAprovacao(a, id))) return { erro: "Conteúdo não encontrado." };
    envio = await envioDe(a, id);
  } catch (e) {
    return erro(e);
  }
  revalidar(id);
  return { aviso: ENVIADO, envio };
}

/** Para mandar de novo a mensagem de um conteúdo que já está com o cliente */
export async function abrirEnvioAction(id: string): Promise<Resultado> {
  try {
    const envio = await dadosParaEnvio(await ator(), id);
    if (!envio) return { erro: "Conteúdo não encontrado." };
    revalidatePath("/aprovacoes"); // pode ter nascido um link novo
    return { envio };
  } catch (e) {
    return erro(e);
  }
}

export async function reagendarAction(id: string, data: string): Promise<Resultado> {
  try {
    const r = await reagendarConteudo(await ator(), id, data);
    if (!r) return { erro: "Conteúdo não encontrado." };
    revalidar(id);
    return r.reenviado
      ? { aviso: `“${r.conteudo.titulo}” mudou de data. Como já estava com o cliente, a versão ${r.conteudo.versao} foi enviada para nova aprovação.` }
      : { aviso: `“${r.conteudo.titulo}” reagendado.` };
  } catch (e) {
    return erro(e);
  }
}

export async function checklistAction(id: string, indice: number): Promise<Resultado> {
  try {
    await alternarChecklist(await ator(), id, indice);
  } catch (e) {
    return erro(e);
  }
  revalidar(id);
}

export async function comentarAction(id: string, texto: string): Promise<Resultado> {
  try {
    await comentarInterno(await ator(), id, texto);
  } catch (e) {
    return erro(e);
  }
  revalidatePath(`/conteudos/${id}`);
}

export async function prepararEnvioAction(
  id: string,
  arquivos: { nome: string; tipo: string; tamanho: number }[],
): Promise<{ erro?: string; envios?: { chave: string; url: string }[] }> {
  try {
    const envios = await prepararEnvio(await ator(), id, arquivos);
    return envios ? { envios } : { erro: "Conteúdo não encontrado." };
  } catch (e) {
    return { erro: erro(e)?.erro };
  }
}

const avisoDeVersao = (r: { reenviado: boolean; conteudo: { versao: number } }, padrao: string): Resultado => ({
  aviso: r.reenviado ? `Versão ${r.conteudo.versao} criada e enviada de novo para aprovação do cliente.` : padrao,
});

export async function anexarMidiasAction(id: string, enviados: { chave: string; nome: string }[]): Promise<Resultado> {
  try {
    const r = await anexarMidias(await ator(), id, enviados);
    if (!r) return { erro: "Conteúdo não encontrado." };
    revalidar(id);
    return avisoDeVersao(r, enviados.length > 1 ? "Arquivos anexados." : "Arquivo anexado.");
  } catch (e) {
    return erro(e);
  }
}

export async function removerMidiaAction(id: string, midiaId: string): Promise<Resultado> {
  try {
    const r = await removerMidia(await ator(), id, midiaId);
    if (!r) return { erro: "Arquivo não encontrado." };
    revalidar(id);
    return avisoDeVersao(r, "Arquivo removido.");
  } catch (e) {
    return erro(e);
  }
}

export async function excluirConteudoAction(id: string): Promise<Resultado> {
  try {
    await excluirConteudo(await ator(), id);
  } catch (e) {
    return erro(e);
  }
  revalidar();
  redirect("/conteudos");
}

export async function criarLinkAction(clienteId: string, dias: number): Promise<{ erro?: string; token?: string }> {
  try {
    const l = await criarLink(await ator(), clienteId, dias);
    revalidatePath("/aprovacoes");
    return { token: l.token };
  } catch (e) {
    return { erro: erro(e)?.erro };
  }
}

export async function revogarLinkAction(id: string): Promise<Resultado> {
  try {
    await revogarLink(await ator(), id);
  } catch (e) {
    return erro(e);
  }
  revalidatePath("/aprovacoes");
}
