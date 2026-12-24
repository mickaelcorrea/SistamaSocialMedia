import { afterAll, beforeAll, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, pool } from "@/db";
import { arquivos, clientes, conteudos, member, organization, session, user, verification } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { criarCliente, type Ator } from "@/server/clientes";
import { agenciasDoPainel, ehDono, novasPorMes } from "@/server/dono";
import { htmlDoEmail } from "@/server/email";

const criar = async (nome: string, dias: number): Promise<Ator> => {
  const [o] = await db.insert(organization).values({ name: nome, slug: crypto.randomUUID(), createdAt: new Date(Date.UTC(2026, 11, dias)) }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${nome}@teste.dev` }).returning();
  await db.insert(member).values({ organizationId: o.id, userId: u.id, role: "owner", createdAt: new Date() });
  return { organizationId: o.id, userId: u.id, papel: "owner" };
};
let A: Ator;

beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${arquivos}, ${conteudos}, ${clientes}, ${session}, ${member}, ${organization}, ${user}, ${verification} CASCADE`);
  A = await criar("a", 1);
  await criar("b", 2);
  const c = await criarCliente(A, { empresa: "Café" });
  const org = { organizationId: A.organizationId, clienteId: c.id };
  await comOrganizacao(A.organizationId, async (tx) => {
    await tx.insert(arquivos).values({ ...org, pasta: "Logos", nome: "a", chave: "k", tipo: "image/png", tamanho: 100 });
    await tx.insert(conteudos).values([
      { ...org, titulo: "Um", midias: [1, 2].map((i) => ({ id: `${i}`, chave: `${i}`, nome: "a", tipo: "image/png", tamanho: 10 })) },
      { ...org, titulo: "Dois" },
    ]);
  });
});
afterAll(() => pool.end());

it("só entra no painel quem está em DONO_EMAILS", () => {
  delete process.env.DONO_EMAILS;
  expect([ehDono("a@x.com"), ehDono("")]).toEqual([false, false]);
  process.env.DONO_EMAILS = " Dono@x.com, outro@x.com,";
  expect([ehDono("dono@X.com"), ehDono("outro@x.com"), ehDono("a@x.com"), ehDono("")]).toEqual([true, true, false, false]);
});

it("soma os números de cada agência separadamente", async () => {
  const [b, a] = await agenciasDoPainel();
  expect(a).toMatchObject({ nome: "a", dono: { email: "a@teste.dev" }, pessoas: 1, clientes: 1, conteudos: 2, bytes: 120, ultimoAcesso: null });
  expect(b).toMatchObject({ nome: "b", pessoas: 1, clientes: 0, conteudos: 0, bytes: 0 });
});

it("o papel do painel não lê o conteúdo das agências nem grava", async () => {
  const tentar = (q: ReturnType<typeof sql>) => db.transaction(async (tx) => { await tx.execute(sql`SET LOCAL ROLE pauta_painel`); await tx.execute(q); });
  await tentar(sql`SELECT id FROM clientes`);
  for (const q of [sql`SELECT empresa FROM clientes`, sql`SELECT legenda FROM conteudos`, sql`DELETE FROM clientes`, sql`SELECT * FROM lancamentos`, sql`SELECT email FROM "user"`])
    await expect(tentar(q)).rejects.toMatchObject({ cause: { code: "42501" } });
});

it("conta agências novas no mês de São Paulo", () => {
  const r = novasPorMes([new Date("2027-01-01T01:00:00Z"), new Date("2027-01-05T12:00:00Z")], new Date("2027-01-10T12:00:00Z"));
  expect(r.map((m) => m.valor)).toEqual([0, 0, 0, 0, 1, 1]);
  expect(r[5].label).toBe("jan");
});

it("nome digitado não vira HTML no e-mail", () => {
  const h = htmlDoEmail({ para: "", assunto: "", texto: '<a href="x">oi', botao: { rotulo: "Ir", url: "https://x.dev/?a=1&b=2" }, rodape: "" });
  expect(h).toContain("&lt;a href=&quot;x&quot;&gt;oi");
  expect(h).toContain('href="https://x.dev/?a=1&amp;b=2"');
});

it("trocar a senha pelo link derruba as sessões antigas, e o link só vale uma vez", async () => {
  await auth.api.signUpEmail({ body: { name: "Ana", email: "ana@teste.dev", password: "senha-antiga" } });
  await auth.api.requestPasswordReset({ body: { email: "ana@teste.dev", redirectTo: "/redefinir-senha" } });
  const [v] = await db.select().from(verification);
  const token = v.identifier.replace("reset-password:", "");
  await auth.api.resetPassword({ body: { newPassword: "senha-nova-1", token } });
  const [ana] = await db.select().from(user).where(eq(user.email, "ana@teste.dev"));
  expect(await db.$count(session, eq(session.userId, ana.id))).toBe(0);
  await expect(auth.api.resetPassword({ body: { newPassword: "senha-nova-2", token } })).rejects.toThrow();
  await expect(auth.api.signInEmail({ body: { email: "ana@teste.dev", password: "senha-antiga" } })).rejects.toThrow();
  expect((await auth.api.signInEmail({ body: { email: "ana@teste.dev", password: "senha-nova-1" } })).user.id).toBe(ana.id);
});
