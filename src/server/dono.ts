import { and, asc, count, desc, eq, max, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { arquivos, assinaturas, clientes, conteudos, member, organization, session, user } from "@/db/schema";
import type { AssinaturaVista } from "@/lib/planos";

export function emailDeDono(email: string) {
  // Aceita o valor colado com aspas, espaços, ponto e vírgula ou uma conta por linha
  const donos: string[] = (process.env.DONO_EMAILS ?? "").toLowerCase().match(/[^\s,;"'<>]+@[^\s,;"'<>]+/g) ?? [];
  return donos.includes(email.trim().toLowerCase());
}

/**
 * Dono do sistema: e-mail em DONO_EMAILS e conta confirmada. O cadastro comum não confirma
 * e-mail, então só saber o endereço do dono não dá acesso: a confirmação vem do código
 * secreto digitado em /dono (ver acesso-dono.ts).
 */
export const ehDono = (u: { email: string; verificado: boolean }) => u.verificado && emailDeDono(u.email);

export type AgenciaNoPainel = {
  id: string;
  nome: string;
  desde: Date;
  dono: { nome: string; email: string } | null;
  pessoas: number;
  clientes: number;
  conteudos: number;
  bytes: number;
  ultimoAcesso: Date | null;
  assinatura: AssinaturaVista | null;
};

const DIA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
/** Dia em São Paulo, no formato AAAA-MM-DD */
export const diaSP = (d: Date) => DIA.format(d);

const colunasDoDono = { nome: user.name, email: user.email };
const EH_PROPRIETARIO = sql`'owner' = any(string_to_array(replace(${member.role}, ' ', ''), ','))`;

/** Quem chama precisa ter passado por ehDono. */
export async function agenciaDoPainel(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [o] = await db.select({ id: organization.id, nome: organization.name, desde: organization.createdAt }).from(organization).where(eq(organization.id, id)).limit(1);
  if (!o) return null;
  const [dono] = await db
    .select(colunasDoDono)
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .where(and(eq(member.organizationId, id), EH_PROPRIETARIO))
    .orderBy(asc(member.createdAt))
    .limit(1);
  return { ...o, dono: dono ?? null };
}

/** Quem chama precisa ter passado por ehDono. Só números: o conteúdo das agências não é lido. */
export async function agenciasDoPainel(): Promise<AgenciaNoPainel[]> {
  const [orgs, donos, pessoas, acessos, planos, uso] = await Promise.all([
    db.select({ id: organization.id, nome: organization.name, desde: organization.createdAt }).from(organization).orderBy(desc(organization.createdAt)),
    db
      .select({ org: member.organizationId, ...colunasDoDono })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(EH_PROPRIETARIO)
      .orderBy(asc(member.createdAt)),
    db.select({ org: member.organizationId, total: count() }).from(member).groupBy(member.organizationId),
    db.select({ org: session.activeOrganizationId, em: max(session.updatedAt) }).from(session).groupBy(session.activeOrganizationId),
    db.select().from(assinaturas),
    db.transaction(async (tx) => {
      // Papel que só enxerga contagens e tamanhos (ver drizzle/0016_painel_dono.sql)
      await tx.execute(sql`SET LOCAL ROLE pauta_painel`);
      const c = await tx.select({ org: clientes.organizationId, total: count(clientes.id) }).from(clientes).groupBy(clientes.organizationId);
      const t = await tx
        .select({
          org: conteudos.organizationId,
          total: count(conteudos.id),
          bytes: sql<string>`coalesce(sum((select sum((m->>'tamanho')::bigint) from jsonb_array_elements(${conteudos.midias}) m)), 0)`,
        })
        .from(conteudos)
        .groupBy(conteudos.organizationId);
      const a = await tx
        .select({ org: arquivos.organizationId, bytes: sql<string>`sum(${arquivos.tamanho})` })
        .from(arquivos)
        .groupBy(arquivos.organizationId);
      return { c, t, a };
    }),
  ]);
  const de = <T extends { org: string | null }>(linhas: T[], id: string) => linhas.find((l) => l.org === id);
  return orgs.map((o) => {
    const dono = de(donos, o.id);
    const conteudo = de(uso.t, o.id);
    return {
      ...o,
      dono: dono ? { nome: dono.nome, email: dono.email } : null,
      pessoas: de(pessoas, o.id)?.total ?? 0,
      clientes: de(uso.c, o.id)?.total ?? 0,
      conteudos: conteudo?.total ?? 0,
      bytes: Number(conteudo?.bytes ?? 0) + Number(de(uso.a, o.id)?.bytes ?? 0),
      ultimoAcesso: de(acessos, o.id)?.em ?? null,
      assinatura: planos.find((p) => p.organizationId === o.id) ?? null,
    };
  });
}

const MES = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" });
const ROTULO = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "short" });

/** Agências novas por mês, do mais antigo ao atual */
export function novasPorMes(datas: Date[], hoje: Date, meses = 6) {
  const [ano, mes] = MES.format(hoje).split("-").map(Number);
  return Array.from({ length: meses }, (_, i) => {
    const inicio = new Date(Date.UTC(ano, mes - meses + i, 1));
    const chave = inicio.toISOString().slice(0, 7);
    return { label: ROTULO.format(inicio).replace(".", ""), valor: datas.filter((d) => MES.format(d) === chave).length };
  });
}
