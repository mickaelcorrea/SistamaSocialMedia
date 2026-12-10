import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, uuid, date } from "drizzle-orm/pg-core";
import { organization, user } from "./auth-schema";

// Tabelas de login, organizações, membros e convites (formato do Better Auth)
export * from "./auth-schema";

/*
  Regra de ouro do multi-tenant: toda tabela de negócio tem organization_id
  e Row Level Security ligada (ver drizzle/0001_rls.sql). O banco só devolve
  linhas da organização definida na transação por app.org_id.
*/

export type Briefing = {
  publico: string;
  objetivos: string;
  tomDeVoz: string;
  diferenciais: string;
  concorrentes: string;
  pilares: string[];
};

export const clientes = pgTable(
  "clientes",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid()
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    empresa: text().notNull(),
    responsavel: text().notNull().default(""),
    segmento: text().notNull().default(""),
    email: text().notNull().default(""),
    whatsapp: text().notNull().default(""),
    instagram: text().notNull().default(""),
    status: text({ enum: ["ativo", "pausado", "inativo"] }).notNull().default("ativo"),
    inicio: date({ mode: "string" }),
    vencimentoDia: integer(),
    // Valores em centavos para não ter erro de arredondamento
    valorMensalCentavos: integer().notNull().default(0),
    servicos: text().array().notNull().default(sql`'{}'::text[]`),
    canais: text().array().notNull().default(sql`'{}'::text[]`),
    cor: text().notNull().default("bg-vinho"),
    paleta: text().array().notNull().default(sql`'{}'::text[]`),
    briefing: jsonb().$type<Briefing>().notNull().default({
      publico: "",
      objetivos: "",
      tomDeVoz: "",
      diferenciais: "",
      concorrentes: "",
      pilares: [],
    }),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index("clientes_org_idx").on(t.organizationId, t.empresa)],
);

export type Cliente = typeof clientes.$inferSelect;
export type NovoCliente = typeof clientes.$inferInsert;
