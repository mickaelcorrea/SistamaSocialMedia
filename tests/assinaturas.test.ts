import { afterAll, beforeAll, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { clientes, organization } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { proximoVencimento, situacaoDoPlano, valorMensal, type AssinaturaVista } from "@/lib/planos";
import { assinaturaDe, desfazerPagamento, excluirAgenciaVazia, pagamentosDe, registrarPagamento, salvarPlano } from "@/server/assinaturas";
import { criarCliente } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";

let org: string, outra: string;
beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${organization} CASCADE`);
  [org, outra] = (await db.insert(organization).values(["a", "b"].map((n) => ({ name: n, slug: crypto.randomUUID(), createdAt: new Date() }))).returning()).map((o) => o.id);
});
afterAll(() => pool.end());

const base: AssinaturaVista = { plano: "pro", ciclo: "mensal", valorCentavos: 14900, pagoAte: null, cancelada: false };

it("situação do plano", () => {
  const s = (a: Partial<AssinaturaVista> | null, desde = "2026-12-01", hoje = "2026-12-24") => situacaoDoPlano(a && { ...base, ...a }, desde, hoje).id;
  expect([s(null, "2026-12-11"), s(null, "2026-12-10")]).toEqual(["teste", "teste_fim"]);
  expect(situacaoDoPlano(null, "2026-12-11", "2026-12-24").label).toBe("Em teste, falta 1 dia");
  expect([s({}), s({ pagoAte: "2026-12-23" }), s({ pagoAte: "2026-12-24" }), s({ pagoAte: "2026-12-30" })]).toEqual(["aguardando", "vencido", "vencendo", "em_dia"]);
  expect([s({ valorCentavos: 0 }), s({ cancelada: true, pagoAte: "2027-12-30" })]).toEqual(["cortesia", "cancelado"]);
});

it("próximo vencimento e valor por mês", () => {
  expect(proximoVencimento(null, "mensal", "2027-01-31")).toBe("2027-02-28");
  expect(proximoVencimento("2026-12-20", "mensal", "2026-12-24")).toBe("2027-01-20");
  expect(proximoVencimento("2026-09-20", "mensal", "2026-12-24")).toBe("2027-01-24");
  expect(proximoVencimento("2027-01-05", "anual", "2026-12-24")).toBe("2028-01-05");
  expect(valorMensal({ ...base, ciclo: "anual", valorCentavos: 149000 })).toBe(12417);
});

it("registra e desfaz pagamentos sem mexer em outra agência", async () => {
  const pg = (ate: string) => registrarPagamento(org, { valorCentavos: 14900, pagoEm: "2026-12-24", ate });
  await expect(pg("2027-01-24")).rejects.toBeInstanceOf(ErroRegra);
  for (const o of [org, outra]) await salvarPlano(o, { plano: "pro", ciclo: "mensal", valorCentavos: 14900, cancelada: false });
  await pg("2027-01-24");
  await expect(pg("2027-01-24")).rejects.toThrow(/depois do atual/);
  await pg("2027-02-24");
  await salvarPlano(org, { plano: "agencia", ciclo: "mensal", valorCentavos: 30000, cancelada: false });
  expect(await assinaturaDe(org)).toMatchObject({ plano: "agencia", pagoAte: "2027-02-24" });
  const [novo, antigo] = await pagamentosDe(org);
  await expect(desfazerPagamento(org, antigo.id)).rejects.toBeInstanceOf(ErroRegra);
  await expect(desfazerPagamento(outra, novo.id)).rejects.toBeInstanceOf(ErroRegra);
  await desfazerPagamento(org, novo.id);
  expect((await assinaturaDe(org))?.pagoAte).toBe("2027-01-24");
  await desfazerPagamento(org, antigo.id);
  expect((await assinaturaDe(org))?.pagoAte).toBeNull();
  expect((await assinaturaDe(outra))?.pagoAte).toBeNull();
  await expect(salvarPlano("x", { ...base, cancelada: false })).rejects.toBeInstanceOf(ErroRegra);
});

it("só exclui agência vazia, com o nome certo", async () => {
  const [vazia] = await db.insert(organization).values({ name: "Teste", slug: crypto.randomUUID(), createdAt: new Date() }).returning();
  const c = await criarCliente({ organizationId: vazia.id, userId: null as never, papel: "owner" }, { empresa: "Café" });
  await expect(excluirAgenciaVazia(vazia.id, "Teste")).rejects.toThrow(/vazia/);
  await comOrganizacao(vazia.id, (tx) => tx.delete(clientes).where(eq(clientes.id, c.id)));
  await expect(excluirAgenciaVazia(vazia.id, "teste")).rejects.toThrow(/nome digitado/);
  await excluirAgenciaVazia(vazia.id, " Teste ");
  expect((await db.select().from(organization)).map((o) => o.id).sort()).toEqual([org, outra].sort());
});

it("o papel das agências não lê nem grava assinaturas", async () => {
  for (const q of [sql`SELECT * FROM assinaturas`, sql`UPDATE assinaturas SET pago_ate = '2099-01-01'`, sql`SELECT * FROM pagamentos_assinatura`])
    await expect(comOrganizacao(org, (tx) => tx.execute(q))).rejects.toMatchObject({ cause: { code: "42501" } });
});
