import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { member, user } from "@/db/schema";

// Pessoas da organização (para escolher responsável). Tabelas do login não têm RLS,
// então o filtro por organização aqui é obrigatório.
export async function listarMembros(organizationId: string) {
  return db
    .select({ id: user.id, nome: user.name })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .where(eq(member.organizationId, organizationId))
    .orderBy(asc(user.name));
}
