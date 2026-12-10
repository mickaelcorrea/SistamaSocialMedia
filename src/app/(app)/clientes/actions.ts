"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { obterContexto } from "@/server/contexto";
import {
  atualizarCliente, criarCliente, excluirCliente, SemPermissao, type Ator, type ClienteEntrada,
} from "@/server/clientes";

export type EstadoForm = { erro?: string; campos?: Record<string, string> } | undefined;

async function ator(): Promise<Ator> {
  const ctx = await obterContexto();
  return { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
}

const lista = (v: FormDataEntryValue | null, sep: RegExp) =>
  String(v ?? "")
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean);

function lerFormulario(f: FormData): ClienteEntrada {
  const venc = String(f.get("vencimentoDia") ?? "").trim();
  return {
    empresa: String(f.get("empresa") ?? ""),
    responsavel: String(f.get("responsavel") ?? ""),
    segmento: String(f.get("segmento") ?? ""),
    email: String(f.get("email") ?? "").trim(),
    whatsapp: String(f.get("whatsapp") ?? ""),
    instagram: String(f.get("instagram") ?? ""),
    status: String(f.get("status") ?? "ativo") as "ativo",
    inicio: String(f.get("inicio") ?? ""),
    vencimentoDia: venc ? Number(venc) : undefined,
    valorMensal: Number(String(f.get("valorMensal") ?? "0").replace(/\./g, "").replace(",", ".")) || 0,
    servicos: lista(f.get("servicos"), /\n/),
    canais: f.getAll("canais").map(String) as ClienteEntrada["canais"],
    paleta: f.getAll("paleta").map(String).filter((c) => /^#[0-9a-fA-F]{6}$/.test(c)),
    briefing: {
      publico: String(f.get("publico") ?? ""),
      objetivos: String(f.get("objetivos") ?? ""),
      tomDeVoz: String(f.get("tomDeVoz") ?? ""),
      diferenciais: String(f.get("diferenciais") ?? ""),
      concorrentes: String(f.get("concorrentes") ?? ""),
      pilares: lista(f.get("pilares"), /[,\n]/),
    },
  };
}

function traduzirErro(e: unknown): EstadoForm {
  if (e instanceof SemPermissao) return { erro: e.message };
  if (e instanceof ZodError) {
    const campos: Record<string, string> = {};
    for (const i of e.issues) campos[String(i.path[0])] ??= i.message;
    return { erro: "Confira os campos destacados.", campos };
  }
  console.error(e);
  return { erro: "Não foi possível salvar. Tente novamente." };
}

export async function salvarCliente(id: string | null, _prev: EstadoForm, f: FormData): Promise<EstadoForm> {
  const a = await ator();
  let destino: string;
  try {
    const dados = lerFormulario(f);
    if (id) {
      const c = await atualizarCliente(a, id, dados);
      if (!c) return { erro: "Cliente não encontrado." };
      destino = `/clientes/${c.id}`;
    } else {
      const c = await criarCliente(a, dados);
      destino = `/clientes/${c.id}`;
    }
  } catch (e) {
    return traduzirErro(e);
  }
  revalidatePath("/clientes");
  redirect(destino);
}

export async function removerCliente(id: string) {
  const a = await ator();
  try {
    await excluirCliente(a, id);
  } catch (e) {
    return traduzirErro(e);
  }
  revalidatePath("/clientes");
  redirect("/clientes");
}
