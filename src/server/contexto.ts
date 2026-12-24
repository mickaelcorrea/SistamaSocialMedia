import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { member, organization } from "@/db/schema";
import { documentoDe } from "./agencia";
import { ehDono } from "./dono";

export type Contexto = {
  usuario: { id: string; nome: string; email: string; verificado: boolean };
  organizacao: { id: string; nome: string; slug: string; documento: string };
  papel: string;
};

/** Conta do dono do sistema, que não precisa ter agência. Para as outras a página não existe. */
export const exigirDono = cache(async () => {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) redirect("/login?voltar=/admin");
  const usuario = { id: sessao.user.id, nome: sessao.user.name, email: sessao.user.email, verificado: sessao.user.emailVerified };
  if (!ehDono(usuario)) {
    // Sem e-mails no log: só ajuda a saber se a variável chegou nesta publicação
    console.warn(`[painel do dono] acesso negado, DONO_EMAILS ${process.env.DONO_EMAILS ? "definida" : "vazia"}`);
    notFound();
  }
  return { usuario, temAgencia: Boolean(sessao.session.activeOrganizationId) };
});

/**
 * Sessão + organização ativa + papel da pessoa nela.
 * Memorizado por requisição. Sem sessão vai para o login; sem organização, para o onboarding.
 */
export const obterContexto = cache(async (): Promise<Contexto> => {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) redirect("/login");

  const usuario = { id: sessao.user.id, nome: sessao.user.name, email: sessao.user.email, verificado: sessao.user.emailVerified };
  // O dono do sistema não precisa de agência: cai direto no painel dele
  const semAgencia = ehDono(usuario) ? "/admin" : "/criar-organizacao";
  const orgId = sessao.session.activeOrganizationId;
  if (!orgId) redirect(semAgencia);

  // O papel vem sempre do banco, nunca do navegador
  const [linha] = await db
    .select({ papel: member.role, nome: organization.name, slug: organization.slug, metadata: organization.metadata })
    .from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId))
    .where(and(eq(member.organizationId, orgId), eq(member.userId, sessao.user.id)))
    .limit(1);

  if (!linha) redirect(semAgencia);

  return {
    usuario,
    organizacao: { id: orgId, nome: linha.nome, slug: linha.slug, documento: documentoDe(linha.metadata) },
    papel: linha.papel,
  };
});
