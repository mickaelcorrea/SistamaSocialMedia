"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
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

// Aceita "1800", "1.800,00", "R$ 1.800" e também "1800.00", que alguns teclados de celular escrevem
function lerValor(texto: string) {
  const t = texto.replace(/[^\d.,]/g, "");
  const comoNumero = /^\d+\.\d{1,2}$/.test(t) ? t : t.replace(/\./g, "").replace(",", ".");
  return Number(comoNumero) || 0;
}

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
    valorMensal: lerValor(String(f.get("valorMensal") ?? "")),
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

// O zod responde em inglês quando a regra não tem texto próprio
function mensagem(i: ZodError["issues"][number]) {
  if (i.code === "too_big") {
    if (i.origin === "array") return `Use no máximo ${i.maximum} itens`;
    if (i.origin !== "string") return `O máximo é ${Number(i.maximum).toLocaleString("pt-BR")}`;
    const emLista = typeof i.path.at(-1) === "number";
    return emLista ? `Cada item pode ter até ${i.maximum} caracteres` : `Use no máximo ${i.maximum} caracteres`;
  }
  return i.path[0] === "empresa" || i.path[0] === "email" ? i.message : "Valor inválido";
}

function traduzirErro(e: unknown): EstadoForm {
  unstable_rethrow(e); // o redirecionamento para o login também chega aqui
  if (e instanceof SemPermissao) return { erro: e.message };
  if (e instanceof ZodError) {
    const campos: Record<string, string> = {};
    for (const i of e.issues) campos[String(i.path[0] === "briefing" ? i.path[1] : i.path[0])] ??= mensagem(i);
    return { erro: "Confira os campos destacados.", campos };
  }
  console.error(e);
  return { erro: "Não foi possível salvar. Tente novamente." };
}

export async function salvarCliente(id: string | null, _prev: EstadoForm, f: FormData): Promise<EstadoForm> {
  let destino: string;
  try {
    const a = await ator();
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
  try {
    await excluirCliente(await ator(), id);
  } catch (e) {
    return traduzirErro(e);
  }
  revalidatePath("/clientes");
  redirect("/clientes");
}
