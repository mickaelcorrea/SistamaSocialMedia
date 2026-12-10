import { sql } from "drizzle-orm";
import { db } from "./index";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Executa `fn` dentro de uma transação presa a uma organização.
 * O Postgres aplica as políticas de RLS: qualquer consulta só enxerga e só grava
 * linhas desta organização, mesmo que o código esqueça um filtro.
 */
export async function comOrganizacao<T>(organizationId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (!UUID.test(organizationId)) throw new Error("Organização inválida");
  return db.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL ROLE pauta_app`);
    await tx.execute(sql`SELECT set_config('app.org_id', ${organizationId}, true)`);
    return fn(tx);
  });
}
