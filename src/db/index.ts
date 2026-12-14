import { drizzle } from "drizzle-orm/node-postgres";
import { attachDatabasePool } from "@vercel/functions";
import { PoolResistente } from "./pool";
import * as schema from "./schema";

// Um único pool por processo (no dev o Next recarrega módulos, então guardamos no globalThis)
const g = globalThis as unknown as { __pautaPool?: PoolResistente };

export const pool =
  g.__pautaPool ??
  new PoolResistente({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 8_000,
  });

// Na Vercel, fecha as conexões ociosas antes de a função ser congelada
if (process.env.VERCEL) attachDatabasePool(pool);

if (process.env.NODE_ENV !== "production") g.__pautaPool = pool;

export const db = drizzle(pool, { schema, casing: "snake_case" });
export type DB = typeof db;
