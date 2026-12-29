import { afterAll, beforeAll, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { acessosCliente, clientes, member, organization, user } from "@/db/schema";
import { cifrar, decifrar } from "@/server/cofre";
import { criarCliente, excluirCliente, SemPermissao, type Ator } from "@/server/clientes";
import { excluirAcesso, listarAcessos, revelarSenha, salvarAcesso } from "@/server/acessos";
import { comOrganizacao } from "@/db/tenant";

process.env.CREDENCIAIS_KEY ||= "chave-de-teste-das-senhas-dos-clientes";

let A: Ator, B: Ator, cliA: string, cliB: string;

async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}
beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${acessosCliente}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
  cliA = (await criarCliente(A, { empresa: "Padaria" })).id;
  cliB = (await criarCliente(B, { empresa: "Academia" })).id;
});
afterAll(() => pool.end());

it("criptografa e abre de volta, sem repetir o mesmo texto", () => {
  const a = cifrar("s3nh@ forte"), b = cifrar("s3nh@ forte");
  expect(a).not.toContain("s3nh@");
  expect(a).not.toBe(b);
  expect(decifrar(a)).toBe("s3nh@ forte");
  const [v, iv, tag, dados] = a.split(".");
  expect(() => decifrar([v, iv, tag, dados.slice(0, -2) + "AA"].join("."))).toThrow();
});

it("sem CREDENCIAIS_KEY usa a chave derivada, e as duas continuam abrindo", () => {
  const antes = process.env.CREDENCIAIS_KEY;
  delete process.env.CREDENCIAIS_KEY;
  const semChave = cifrar("abc");
  expect(semChave.startsWith("va.")).toBe(true);
  process.env.CREDENCIAIS_KEY = antes;
  const comChave = cifrar("def");
  expect(comChave.startsWith("v1.")).toBe(true);
  expect(decifrar(semChave)).toBe("abc");
  expect(decifrar(comChave)).toBe("def");
});

it("guarda, lista sem a senha e revela só a pedido", async () => {
  const novo = (await salvarAcesso(A, cliA, null, { rede: "instagram", usuario: "@padaria", senha: "pao-quente-123" }))!;
  const [linha] = await comOrganizacao(A.organizationId, (tx) => tx.select().from(acessosCliente).where(eq(acessosCliente.id, novo.id)));
  expect(linha.senhaCifrada).not.toContain("pao-quente");

  const lista = await listarAcessos(A, cliA);
  expect(lista).toHaveLength(1);
  expect(lista[0]).toMatchObject({ usuario: "@padaria", temSenha: true });
  expect(JSON.stringify(lista)).not.toContain("pao-quente");

  expect(await revelarSenha({ ...A, papel: "editor" }, novo.id)).toBe("pao-quente-123");

  // Editar sem senha mantém a atual; com senha troca
  await salvarAcesso(A, cliA, novo.id, { rede: "instagram", usuario: "@padaria.oficial", senha: "" });
  expect(await revelarSenha(A, novo.id)).toBe("pao-quente-123");
  await salvarAcesso(A, cliA, novo.id, { rede: "instagram", usuario: "@padaria.oficial", senha: "nova" });
  expect(await revelarSenha(A, novo.id)).toBe("nova");
  expect((await listarAcessos(A, cliA))[0].usuario).toBe("@padaria.oficial");
});

it("respeita os papéis", async () => {
  const { id } = (await salvarAcesso(A, cliA, null, { usuario: "x", senha: "y" }))!;
  await expect(listarAcessos({ ...A, papel: "designer" }, cliA)).rejects.toBeInstanceOf(SemPermissao);
  await expect(revelarSenha({ ...A, papel: "designer" }, id)).rejects.toBeInstanceOf(SemPermissao);
  await expect(salvarAcesso({ ...A, papel: "editor" }, cliA, null, { usuario: "x", senha: "y" })).rejects.toBeInstanceOf(SemPermissao);
  await expect(excluirAcesso({ ...A, papel: "editor" }, id)).rejects.toBeInstanceOf(SemPermissao);
  expect(await listarAcessos({ ...A, papel: "atendimento" }, cliA)).not.toHaveLength(0);
  expect(await excluirAcesso({ ...A, papel: "atendimento" }, id)).toEqual({ id });
});

it("não mistura agências, nem pelo banco", async () => {
  const { id } = (await salvarAcesso(B, cliB, null, { usuario: "@academia", senha: "treino" }))!;
  expect(await listarAcessos(A, cliB)).toHaveLength(0);
  expect(await revelarSenha(A, id)).toBeNull();
  expect(await excluirAcesso(A, id)).toBeNull();
  expect(await salvarAcesso(A, cliB, null, { usuario: "intruso", senha: "x" })).toBeNull();
  expect(await salvarAcesso(A, cliA, id, { usuario: "intruso", senha: "x" })).toBeNull();
  // Direto no banco, com o papel da aplicação: a política e o gatilho barram
  await expect(
    comOrganizacao(A.organizationId, (tx) => tx.insert(acessosCliente).values({ organizationId: A.organizationId, clienteId: cliB, usuario: "x" })),
  ).rejects.toThrow();
  const vistos = await comOrganizacao(A.organizationId, (tx) => tx.select().from(acessosCliente));
  expect(vistos.every((v) => v.organizationId === A.organizationId)).toBe(true);
  expect(await revelarSenha(B, id)).toBe("treino");
});

it("some junto com o cliente", async () => {
  const c = await criarCliente(A, { empresa: "Temporário" });
  await salvarAcesso(A, c.id, null, { usuario: "u", senha: "s" });
  await excluirCliente(A, c.id);
  expect(await comOrganizacao(A.organizationId, (tx) => tx.select().from(acessosCliente).where(eq(acessosCliente.clienteId, c.id)))).toHaveLength(0);
});
