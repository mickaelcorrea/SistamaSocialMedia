import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Um único pool por processo (no dev o Next recarrega módulos, então guardamos no globalThis)
const g = globalThis as unknown as { __pautaPool?: Pool };

export const pool =
  g.__pautaPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") g.__pautaPool = pool;

export const db = drizzle(pool, { schema, casing: "snake_case" });
export type DB = typeof db;
