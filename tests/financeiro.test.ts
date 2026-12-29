import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { clientes, lancamentos, member, organization, user } from "@/db/schema";
import { diaNoMes, lerValor, resumir, somaMeses } from "@/lib/financeiro";
import { atualizarCliente, criarCliente, excluirCliente, SemPermissao, type Ator } from "@/server/clientes";
import { atualizarLancamento, criarLancamento, excluirLancamento, lancarMensalidades, listarLancamentos, marcarPagamento, mensalidadesPendentes } from "@/server/financeiro";

let A: Ator, B: Ator;
const HOJE = "2026-12-14";

async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}
beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${lancamentos}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
});
afterAll(() => pool.end());

const despesa = { tipo: "despesa" as const, descricao: "Canva", categoria: "Ferramentas", valor: 54.9, vencimento: "2027-01-31" };

it("contas de mês, dia e valor", () => {
  expect(somaMeses("2026-12", 1)).toBe("2027-01");
  expect(somaMeses("2026-01", -1)).toBe("2025-12");
  expect(diaNoMes("2027-02", 31)).toBe("2027-02-28");
  expect(lerValor("R$ 1.800,50")).toBe(1800.5);
  expect(resumir([
    { tipo: "receita", valorCentavos: 1000, vencimento: "2026-12-01", pagoEm: "2026-12-02" },
    { tipo: "receita", valorCentavos: 500, vencimento: "2026-12-01", pagoEm: null },
    { tipo: "receita", valorCentavos: 300, vencimento: HOJE, pagoEm: null },
    { tipo: "despesa", valorCentavos: 200, vencimento: HOJE, pagoEm: null },
    { tipo: "receita", valorCentavos: 9000, vencimento: HOJE, pagoEm: null, permuta: true },
    { tipo: "despesa", valorCentavos: 700, vencimento: HOJE, pagoEm: HOJE, permuta: true },
  ], HOJE)).toEqual({ recebido: 1000, aReceber: 300, atrasado: 500, qtdAtrasado: 1, pago: 0, aPagar: 200, resultado: 1600, permutaReceita: 9000, permutaDespesa: 700, qtdPermuta: 2 });
});

describe("mensalidades", () => {
  it("lança uma por cliente ativo, sem repetir, e mantém o histórico ao excluir o cliente", async () => {
    const c = await criarCliente(A, { empresa: "Café", valorMensal: 1800.5, vencimentoDia: 31 });
    await criarCliente(A, { empresa: "Pausado", valorMensal: 900, status: "pausado" });
    await criarCliente(A, { empresa: "Sem valor" });
    await criarCliente(A, { empresa: "Futuro", valorMensal: 700, inicio: "2027-03-15" });
    expect((await mensalidadesPendentes(A, "2027-02")).map((p) => p.empresa)).toEqual(["Café"]);
    // Dois cliques ao mesmo tempo não duplicam
    const [x, y] = await Promise.all([lancarMensalidades(A, "2027-02"), lancarMensalidades(A, "2027-02")]);
    expect(x + y).toBe(1);
    expect(await mensalidadesPendentes(A, "2027-02")).toHaveLength(0);
    const { doMes } = await listarLancamentos(A, "2027-02", HOJE);
    expect(doMes).toMatchObject([{ valorCentavos: 180050, vencimento: "2027-02-28", clienteNome: "Café", pagoEm: null }]);
    // Mudar o preço depois não altera o que já foi lançado
    await atualizarCliente(A, c.id, { empresa: "Café", valorMensal: 2000 });
    await excluirCliente(A, c.id);
    expect((await listarLancamentos(A, "2027-02", HOJE)).doMes).toMatchObject([{ valorCentavos: 180050, clienteId: null }]);
  });
});

describe("lançamentos", () => {
  it("repete, paga, edita e exclui os próximos", async () => {
    expect(await criarLancamento(A, { ...despesa, pagoEm: "2027-01-30", repetir: 3 })).toHaveLength(3);
    const jan = (await listarLancamentos(A, "2027-01", HOJE)).doMes[0];
    const fev = (await listarLancamentos(A, "2027-02", HOJE)).doMes.find((l) => l.tipo === "despesa")!;
    expect([jan.pagoEm, fev.pagoEm, fev.vencimento, fev.valorCentavos]).toEqual(["2027-01-30", null, "2027-02-28", 5490]);
    expect(await marcarPagamento(A, jan.id, null)).toBe(true);
    expect((await listarLancamentos(A, "2027-03", "2027-03-05")).anteriores.some((l) => l.id === jan.id)).toBe(true);
    expect(await atualizarLancamento(A, jan.id, { ...despesa, valor: 60 })).toBe(true);
    expect(await excluirLancamento(A, fev.id, true)).toBe(true);
    expect((await listarLancamentos(A, "2027-03", HOJE)).doMes).toHaveLength(0);
    expect((await listarLancamentos(A, "2027-01", HOJE)).doMes).toMatchObject([{ valorCentavos: 6000 }]);
  });

  it("recusa valor vazio e categoria trocada", async () => {
    await expect(criarLancamento(A, { ...despesa, valor: 0 })).rejects.toThrow(/Informe o valor/);
    await expect(criarLancamento(A, { ...despesa, categoria: "Mensalidade" })).rejects.toThrow(/categoria/);
  });

  it("não mistura organizações e só dono e administrador acessam", async () => {
    const [l] = await criarLancamento(B, despesa);
    const cliB = await criarCliente(B, { empresa: "Da B" });
    expect((await listarLancamentos(A, "2027-01", HOJE)).doMes.some((x) => x.id === l.id)).toBe(false);
    expect(await marcarPagamento(A, l.id, HOJE)).toBe(false);
    expect(await excluirLancamento(A, l.id)).toBe(false);
    await expect(criarLancamento(A, { ...despesa, clienteId: cliB.id })).rejects.toThrow();
    for (const papel of ["editor", "designer", "atendimento"])
      await expect(listarLancamentos({ ...A, papel }, "2027-01", HOJE)).rejects.toBeInstanceOf(SemPermissao);
  });
});

describe("permuta", () => {
  it("guarda o que é trocado, fica fora do dinheiro e a mensalidade de cliente em permuta já nasce como permuta", async () => {
    const l = await criarLancamento(A, {
      tipo: "receita", descricao: "Jantar do restaurante", categoria: "Outras receitas", valor: 300, vencimento: "2027-03-05",
      permuta: true, permutaDescricao: "Jantar para 2",
    });
    expect(l).toBeTruthy();
    const { doMes } = await listarLancamentos(A, "2027-03", HOJE);
    const achado = doMes.find((x) => x.descricao === "Jantar do restaurante")!;
    expect([achado.permuta, achado.permutaDescricao]).toEqual([true, "Jantar para 2"]);
    expect(resumir(doMes, HOJE)).toMatchObject({ aReceber: 0, resultado: 0, permutaReceita: 30000 });

    // Sem permuta, a descrição é descartada
    await atualizarLancamento(A, achado.id, {
      tipo: "receita", descricao: "Jantar do restaurante", categoria: "Outras receitas", valor: 300, vencimento: "2027-03-05",
      permuta: false, permutaDescricao: "sobrou",
    });
    const depois = (await listarLancamentos(A, "2027-03", HOJE)).doMes.find((x) => x.id === achado.id)!;
    expect([depois.permuta, depois.permutaDescricao]).toEqual([false, ""]);

    const cli = await criarCliente(A, { empresa: "Restaurante Permuta", valorMensal: 800, vencimentoDia: 5, permuta: true, permutaDescricao: "Almoços da equipe" });
    expect(cli.permuta).toBe(true);
    await lancarMensalidades(A, "2027-04");
    const mens = (await listarLancamentos(A, "2027-04", HOJE)).doMes.find((x) => x.clienteId === cli.id)!;
    expect(mens).toMatchObject({ permuta: true, permutaDescricao: "Almoços da equipe", valorCentavos: 80000 });
    expect(mens.descricao.startsWith("Permuta 04/2027")).toBe(true);
  });
});
