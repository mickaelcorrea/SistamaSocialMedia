import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { organization, user, member, clientes } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import {
  atualizarCliente, criarCliente, excluirCliente, listarClientes, obterCliente, SemPermissao, type Ator,
} from "@/server/clientes";

// Duas agências com um cliente cada. Nenhuma pode ver ou mexer no que é da outra.

let agenciaA: Ator, agenciaB: Ator, designerA: Ator;
let clienteA: string, clienteB: string;

async function criarAgencia(nome: string, papel = "owner") {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db
    .insert(user)
    .values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` })
    .returning();
  await db.insert(member).values({ organizationId: o.id, userId: u.id, role: papel, createdAt: new Date() });
  return { organizationId: o.id, userId: u.id, papel };
}

beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  agenciaA = await criarAgencia("Agencia A");
  agenciaB = await criarAgencia("Agencia B");
  designerA = { ...agenciaA, papel: "designer" };
  clienteA = (await criarCliente(agenciaA, { empresa: "Café da Agência A", valorMensal: 1800 })).id;
  clienteB = (await criarCliente(agenciaB, { empresa: "Clínica da Agência B" })).id;
});

afterAll(async () => {
  await pool.end();
});

describe("isolamento entre organizações", () => {
  it("lista só os clientes da própria organização", async () => {
    const a = await listarClientes(agenciaA);
    const b = await listarClientes(agenciaB);
    expect(a.map((c) => c.empresa)).toEqual(["Café da Agência A"]);
    expect(b.map((c) => c.empresa)).toEqual(["Clínica da Agência B"]);
  });

  it("não abre cliente de outra organização pelo ID", async () => {
    expect(await obterCliente(agenciaA, clienteB)).toBeNull();
    expect((await obterCliente(agenciaA, clienteA))?.empresa).toBe("Café da Agência A");
  });

  it("não altera nem exclui cliente de outra organização", async () => {
    expect(await atualizarCliente(agenciaA, clienteB, { empresa: "Invadido" })).toBeNull();
    expect(await excluirCliente(agenciaA, clienteB)).toBe(false);
    expect((await obterCliente(agenciaB, clienteB))?.empresa).toBe("Clínica da Agência B");
  });

  it("o banco bloqueia mesmo uma consulta sem filtro nenhum (RLS)", async () => {
    const linhas = await comOrganizacao(agenciaA.organizationId, (tx) => tx.select().from(clientes));
    expect(linhas).toHaveLength(1);
    expect(linhas[0].organizationId).toBe(agenciaA.organizationId);
  });

  it("o banco recusa gravar um cliente em nome de outra organização", async () => {
    await expect(
      comOrganizacao(agenciaA.organizationId, (tx) =>
        tx.insert(clientes).values({ organizationId: agenciaB.organizationId, empresa: "Plantado" }),
      ),
    ).rejects.toThrow();
  });

  it("sem organização definida, o banco não devolve nada (falha fechada)", async () => {
    const linhas = await db.transaction(async (tx) => {
      await tx.execute(sql`SET LOCAL ROLE pauta_app`);
      return tx.select().from(clientes);
    });
    expect(linhas).toHaveLength(0);
  });

  it("guarda o valor em centavos", async () => {
    const c = await obterCliente(agenciaA, clienteA);
    expect(c?.valorMensalCentavos).toBe(180000);
  });
});

describe("permissões por papel", () => {
  it("designer vê clientes mas não cria, edita ou exclui", async () => {
    expect(await listarClientes(designerA)).toHaveLength(1);
    await expect(criarCliente(designerA, { empresa: "Novo" })).rejects.toBeInstanceOf(SemPermissao);
    await expect(atualizarCliente(designerA, clienteA, { empresa: "X" })).rejects.toBeInstanceOf(SemPermissao);
    await expect(excluirCliente(designerA, clienteA)).rejects.toBeInstanceOf(SemPermissao);
  });

  it("papel desconhecido não tem acesso a nada", async () => {
    await expect(listarClientes({ ...agenciaA, papel: "member" })).rejects.toBeInstanceOf(SemPermissao);
  });

  it("valida os dados antes de salvar", async () => {
    await expect(criarCliente(agenciaA, { empresa: "X" })).rejects.toThrow();
    await expect(criarCliente(agenciaA, { empresa: "Empresa OK", email: "nao-e-email" })).rejects.toThrow();
  });
});
