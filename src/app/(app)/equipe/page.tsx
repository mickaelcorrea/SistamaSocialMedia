import { and, asc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { invitation, member, user } from "@/db/schema";
import { obterContexto } from "@/server/contexto";
import { pode } from "@/lib/permissions";
import { PageHeader } from "@/components/ui";
import { GerenciarEquipe } from "@/components/equipe";

export default async function EquipePage() {
  const ctx = await obterContexto();

  const membros = await db
    .select({ id: member.id, userId: member.userId, papel: member.role, nome: user.name, email: user.email, desde: member.createdAt })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(member.organizationId, ctx.organizacao.id))
    .orderBy(asc(member.createdAt));

  const convites = await db
    .select({ id: invitation.id, email: invitation.email, papel: invitation.role, expira: invitation.expiresAt })
    .from(invitation)
    .where(
      and(
        eq(invitation.organizationId, ctx.organizacao.id),
        eq(invitation.status, "pending"),
        gt(invitation.expiresAt, new Date()),
      ),
    )
    .orderBy(asc(invitation.createdAt));

  return (
    <>
      <PageHeader title="Equipe" sub={`${membros.length} pessoa(s) em ${ctx.organizacao.nome}`} />
      <GerenciarEquipe
        eu={ctx.usuario.id}
        podeGerenciar={pode(ctx.papel, "invitation", "create")}
        membros={membros.map((m) => ({ ...m, desde: m.desde.toISOString() }))}
        convites={convites.map((c) => ({ ...c, papel: c.papel ?? "editor", expira: c.expira.toISOString() }))}
      />
    </>
  );
}
