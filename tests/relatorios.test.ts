import { afterAll, beforeAll, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { clientes, conteudos, linksDocumento, member, metricas, organization, user } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { divisaoVisualizacoes, engajamento, lerNumero, variacao } from "@/lib/relatorio";
import { criarCliente, SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { enviarRelatorio, obterRelatorio, relatorioDoCliente, salvarMetricas } from "@/server/relatorios";

let A: Ator, B: Ator, cliA: string, cliB: string;
const dados = {
  seguidores: 1100, alcance: 5000, interacoes: 250, visitasPerfil: null, cliquesLink: 0,
  visualizadores: 3200, visualizacoesSeguidores: 4100, visualizacoesNaoSeguidores: 5900, analise: "Bom mês.",
};

async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}
beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${linksDocumento}, ${metricas}, ${conteudos}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
  cliA = (await criarCliente(A, { empresa: "Café A" })).id;
  cliB = (await criarCliente(B, { empresa: "Clínica B" })).id;
});
afterAll(() => pool.end());

it("lê números e calcula variações", () => {
  expect([lerNumero("12.450"), lerNumero(""), lerNumero("0")]).toEqual([12450, null, 0]);
  expect([variacao(110, 100), variacao(90, 100), variacao(5, 0), variacao(null, 5)]).toEqual([10, -10, null, null]);
  expect(engajamento(dados)).toBe(5);
  expect(engajamento({ ...dados, alcance: 0 })).toBeNull();
  expect(divisaoVisualizacoes(dados)).toEqual({ total: 10000, seguidores: 41, naoSeguidores: 59 });
  expect(divisaoVisualizacoes({ ...dados, visualizacoesNaoSeguidores: null })).toBeNull();
});

it("monta o relatório com o mês anterior e só o que foi publicado no mês", async () => {
  await comOrganizacao(A.organizationId, (tx) =>
    tx.insert(conteudos).values([
      { titulo: "No mês", data: "2026-11-30", status: "publicado" as const },
      { titulo: "Só planejado", data: "2026-11-10", status: "aprovado" as const },
      { titulo: "Outro mês", data: "2026-12-01", status: "publicado" as const },
    ].map((c) => ({ ...c, organizationId: A.organizationId, clienteId: cliA }))));
  await salvarMetricas(A, cliA, "2026-10", { ...dados, seguidores: 1000 });
  await salvarMetricas(A, cliA, "2026-11", { ...dados, seguidores: 1 });
  // Salvar de novo corrige o mesmo mês
  await salvarMetricas(A, cliA, "2026-11", dados);
  const r = (await obterRelatorio(A, cliA, "2026-11"))!;
  expect(r.publicados.map((p) => p.titulo)).toEqual(["No mês"]);
  expect([r.atual.seguidores, r.anterior?.seguidores, r.atual.visitasPerfil, r.atual.cliquesLink]).toEqual([1100, 1000, null, 0]);
  expect([r.atual.visualizadores, r.atual.visualizacoesSeguidores, r.atual.visualizacoesNaoSeguidores]).toEqual([3200, 4100, 5900]);
  expect(r.historico).toEqual([{ mes: "2026-10", seguidores: 1000 }, { mes: "2026-11", seguidores: 1100 }]);

  const { token } = await enviarRelatorio(A, cliA, "2026-11", dados);
  expect((await enviarRelatorio(A, cliA, "2026-11", dados)).token).toBe(token);
  expect(await relatorioDoCliente(token)).toMatchObject({ empresa: "Café A", mes: "2026-11", analise: "Bom mês." });
  expect(await relatorioDoCliente("naoexistetoken1234567890")).toBeNull();
});

it("não mistura organizações e respeita o papel", async () => {
  expect(await obterRelatorio(A, cliB, "2026-11")).toBeNull();
  await expect(salvarMetricas(A, cliB, "2026-11", dados)).rejects.toBeInstanceOf(ErroRegra);
  await expect(obterRelatorio({ ...A, papel: "designer" }, cliA, "2026-11")).rejects.toBeInstanceOf(SemPermissao);
});
