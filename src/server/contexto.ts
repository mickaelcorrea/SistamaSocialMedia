import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { member, organization } from "@/db/schema";
import { documentoDe } from "./agencia";

export type Contexto = {
  usuario: { id: string; nome: string; email: string };
  organizacao: { id: string; nome: string; slug: string; documento: string };
  papel: string;
};

/**
 * Sessão + organização ativa + papel da pessoa nela.
 * Memorizado por requisição. Sem sessão vai para o login; sem organização, para o onboarding.
 */
export const obterContexto = cache(async (): Promise<Contexto> => {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) redirect("/login");

  const orgId = sessao.session.activeOrganizationId;
  if (!orgId) redirect("/criar-organizacao");

  // O papel vem sempre do banco, nunca do navegador
  const [linha] = await db
    .select({ papel: member.role, nome: organization.name, slug: organization.slug, metadata: organization.metadata })
    .from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId))
    .where(and(eq(member.organizationId, orgId), eq(member.userId, sessao.user.id)))
    .limit(1);

  if (!linha) redirect("/criar-organizacao");

  return {
    usuario: { id: sessao.user.id, nome: sessao.user.name, email: sessao.user.email },
    organizacao: { id: orgId, nome: linha.nome, slug: linha.slug, documento: documentoDe(linha.metadata) },
    papel: linha.papel,
  };
});
