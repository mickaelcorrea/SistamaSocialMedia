import { afterAll, beforeAll, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { arquivos, clientes, conteudos, member, organization, user } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { modeloDeContrato, PREENCHER } from "@/lib/contrato";
import { atualizarAgencia, documentoDe, lerMetadata, usoDaAgencia } from "@/server/agencia";
import { criarCliente, SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";

let A: Ator, B: Ator;
async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date(), metadata: '{"outro":1}' }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  await db.insert(member).values({ organizationId: o.id, userId: u.id, role: "owner", createdAt: new Date() });
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}
const ler = async (a: Ator) => (await db.select().from(organization).where(eq(organization.id, a.organizationId)))[0];

beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${arquivos}, ${conteudos}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
});
afterAll(() => pool.end());

it("salva nome e documento sem mexer no resto nem em outra agência", async () => {
  await atualizarAgencia(A, { nome: " Lumen ", documento: "11222333000181" });
  const o = await ler(A);
  expect([o.name, documentoDe(o.metadata), lerMetadata(o.metadata).outro]).toEqual(["Lumen", "11.222.333/0001-81", 1]);
  expect((await ler(B)).name).toBe("B");
  await expect(atualizarAgencia(A, { nome: "Lumen", documento: "123" })).rejects.toBeInstanceOf(ErroRegra);
  await expect(atualizarAgencia(A, { nome: " ", documento: "" })).rejects.toThrow(/nome da agência/);
  await expect(atualizarAgencia({ ...A, papel: "editor" }, { nome: "X1", documento: "" })).rejects.toBeInstanceOf(SemPermissao);
  expect([documentoDe(null), documentoDe("quebrado"), documentoDe("[]")]).toEqual(["", "", ""]);
  await atualizarAgencia(A, { nome: "Lumen", documento: "" });
  expect(documentoDe((await ler(A)).metadata)).toBe("");
});

it("o documento entra pronto no contrato", () => {
  const m = modeloDeContrato({ agencia: "Lumen", documentoAgencia: "11.222.333/0001-81", empresa: "Café", responsavel: "", servicos: ["Posts"], valorCentavos: 100, dia: 5, inicio: "2027-01-01", fim: "" });
  expect(m).toContain("Contratada: Lumen, CNPJ ou CPF 11.222.333/0001-81.");
  expect(m.split(PREENCHER)).toHaveLength(2);
});

it("soma só o uso da própria agência", async () => {
  expect(await usoDaAgencia(A)).toEqual({ pessoas: 1, clientes: 0, bytes: 0 });
  const c = await criarCliente(A, { empresa: "Café A" });
  const midia = (id: string, tamanho: number) => ({ id, chave: id, nome: "a", tipo: "image/png", tamanho });
  await comOrganizacao(A.organizationId, async (tx) => {
    await tx.insert(arquivos).values({ organizationId: A.organizationId, clienteId: c.id, pasta: "Logos", nome: "a", chave: crypto.randomUUID(), tipo: "image/png", tamanho: 100 });
    await tx.insert(conteudos).values([
      { organizationId: A.organizationId, clienteId: c.id, titulo: "Um", midias: [midia("1", 20), midia("2", 3)] },
      { organizationId: A.organizationId, clienteId: c.id, titulo: "Dois" },
    ]);
  });
  expect(await usoDaAgencia(A)).toEqual({ pessoas: 1, clientes: 1, bytes: 123 });
  expect((await usoDaAgencia(B)).bytes).toBe(0);
});
