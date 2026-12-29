import { asc, eq, ilike, or, and, type SQL } from "drizzle-orm";
import { z } from "zod";
import { arquivos, clientes, conteudoVersoes, conteudos, type Cliente } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { pode } from "@/lib/permissions";
import { apagarArquivos } from "./arquivos";

// Camada de dados de Clientes. Não depende do Next, então os testes chamam direto.
// Duas proteções em toda função: papel (pode ou não fazer) e organização (RLS no banco).

export class SemPermissao extends Error {
  constructor() {
    super("Você não tem permissão para esta ação.");
  }
}

export type Ator = { organizationId: string; userId: string; papel: string };

const texto = (max: number) => z.string().trim().max(max).default("");

export const clienteSchema = z.object({
  empresa: z.string().trim().min(2, "Informe o nome da empresa").max(120),
  responsavel: texto(120),
  segmento: texto(80),
  email: z.union([z.literal(""), z.email("E-mail inválido")]).default(""),
  whatsapp: texto(30),
  instagram: texto(60),
  status: z.enum(["ativo", "pausado", "inativo"]).default("ativo"),
  inicio: z.union([z.literal(""), z.iso.date()]).default(""),
  vencimentoDia: z.coerce.number().int().min(1).max(31).optional(),
  valorMensal: z.coerce.number().min(0).max(1_000_000).default(0),
  servicos: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  canais: z.array(z.enum(["instagram", "facebook", "tiktok", "linkedin", "pinterest", "youtube"])).default([]),
  cor: texto(40),
  paleta: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).max(8).default([]),
  briefing: z
    .object({
      publico: texto(1000),
      objetivos: texto(1000),
      tomDeVoz: texto(500),
      diferenciais: texto(1000),
      concorrentes: texto(1000),
      pilares: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
      beneficios: texto(1000),
      cuidados: texto(1500),
      evitar: texto(1500),
    })
    .default({ publico: "", objetivos: "", tomDeVoz: "", diferenciais: "", concorrentes: "", pilares: [], beneficios: "", cuidados: "", evitar: "" }),
  permuta: z.boolean().default(false),
  permutaDescricao: texto(300),
});

export type ClienteEntrada = z.input<typeof clienteSchema>;

const CORES = ["bg-vinho", "bg-amber-600", "bg-sky-600", "bg-lime-600", "bg-slate-700", "bg-pink-500", "bg-red-800", "bg-teal-600", "bg-violet-600"];

function paraBanco(d: z.output<typeof clienteSchema>) {
  return {
    empresa: d.empresa,
    responsavel: d.responsavel,
    segmento: d.segmento,
    email: d.email,
    whatsapp: d.whatsapp,
    instagram: d.instagram,
    status: d.status,
    inicio: d.inicio || null,
    vencimentoDia: d.vencimentoDia ?? null,
    valorMensalCentavos: Math.round(d.valorMensal * 100),
    permuta: d.permuta,
    permutaDescricao: d.permuta ? d.permutaDescricao : "",
    servicos: d.servicos,
    canais: d.canais,
    paleta: d.paleta,
    briefing: d.briefing,
  };
}

export async function listarClientes(ator: Ator, filtros: { busca?: string; status?: string } = {}) {
  if (!pode(ator.papel, "cliente", "read")) throw new SemPermissao();
  return comOrganizacao(ator.organizationId, async (tx) => {
    const conds: SQL[] = [];
    if (filtros.busca) {
      const q = `%${filtros.busca.replace(/[%_]/g, "")}%`;
      conds.push(or(ilike(clientes.empresa, q), ilike(clientes.responsavel, q), ilike(clientes.segmento, q))!);
    }
    if (filtros.status && ["ativo", "pausado", "inativo"].includes(filtros.status)) {
      conds.push(eq(clientes.status, filtros.status as Cliente["status"]));
    }
    return tx
      .select()
      .from(clientes)
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(asc(clientes.empresa));
  });
}

export async function obterCliente(ator: Ator, id: string): Promise<Cliente | null> {
  if (!pode(ator.papel, "cliente", "read")) throw new SemPermissao();
  if (!z.uuid().safeParse(id).success) return null;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [c] = await tx.select().from(clientes).where(eq(clientes.id, id)).limit(1);
    return c ?? null;
  });
}

export async function criarCliente(ator: Ator, entrada: ClienteEntrada) {
  if (!pode(ator.papel, "cliente", "create")) throw new SemPermissao();
  const d = clienteSchema.parse(entrada);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const total = await tx.$count(clientes);
    const [novo] = await tx
      .insert(clientes)
      .values({
        ...paraBanco(d),
        // A organização sempre vem da sessão, nunca do formulário
        organizationId: ator.organizationId,
        criadoPor: ator.userId,
        cor: d.cor || CORES[total % CORES.length],
      })
      .returning();
    return novo;
  });
}

export async function atualizarCliente(ator: Ator, id: string, entrada: ClienteEntrada) {
  if (!pode(ator.papel, "cliente", "update")) throw new SemPermissao();
  if (!z.uuid().safeParse(id).success) return null;
  const d = clienteSchema.parse(entrada);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [atual] = await tx
      .update(clientes)
      .set({ ...paraBanco(d), ...(d.cor ? { cor: d.cor } : {}) })
      .where(eq(clientes.id, id))
      .returning();
    return atual ?? null;
  });
}

export async function excluirCliente(ator: Ator, id: string) {
  if (!pode(ator.papel, "cliente", "delete")) throw new SemPermissao();
  if (!z.uuid().safeParse(id).success) return false;
  const chaves = await comOrganizacao(ator.organizationId, async (tx) => {
    const daBiblioteca = await tx.select({ chave: arquivos.chave }).from(arquivos).where(eq(arquivos.clienteId, id));
    const atuais = await tx.select({ midias: conteudos.midias }).from(conteudos).where(eq(conteudos.clienteId, id));
    const antigas = await tx
      .select({ dados: conteudoVersoes.dados })
      .from(conteudoVersoes)
      .innerJoin(conteudos, eq(conteudos.id, conteudoVersoes.conteudoId))
      .where(eq(conteudos.clienteId, id));
    const r = await tx.delete(clientes).where(eq(clientes.id, id)).returning({ id: clientes.id });
    if (!r.length) return null;
    const midias = [...atuais.flatMap((c) => c.midias), ...antigas.flatMap((v) => v.dados.midias ?? [])];
    return [...new Set([...daBiblioteca, ...midias].map((m) => m.chave))];
  });
  if (!chaves) return false;
  await apagarArquivos(chaves);
  return true;
}

export async function contarClientes(organizationId: string) {
  return comOrganizacao(organizationId, (tx) => tx.$count(clientes));
}
