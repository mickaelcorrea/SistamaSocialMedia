import { afterAll, beforeAll, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { biosInstagram, clientes, linksAprovacao, member, organization, user } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { criarCliente, obterCliente, type Ator } from "@/server/clientes";
import { criarLink, ErroRegra, paginaDoCliente } from "@/server/conteudos";
import { decidirBioPeloLink, listarBiosEmAndamento, obterBio, salvarBio } from "@/server/bios";

let A: Ator, B: Ator, cliA: string, cliB: string, tokenA: string, tokenB: string;

async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}
beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${biosInstagram}, ${linksAprovacao}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
  cliA = (await criarCliente(A, { empresa: "Café Aurora", instagram: "@cafeaurora" })).id;
  cliB = (await criarCliente(B, { empresa: "Clínica B" })).id;
  tokenA = (await criarLink(A, cliA)).token;
  tokenB = (await criarLink(B, cliB)).token;
});
afterAll(() => pool.end());

const bio = { nome: "Café Aurora", categoria: "Cafeteria", texto: "☕ Café especial\n📍 Tubarão", link: "cafeaurora.com.br" };

it("rascunho não aparece para o cliente; enviada aparece com a versão", async () => {
  const r = (await salvarBio(A, cliA, bio))!;
  expect([r.status, r.versao]).toEqual(["rascunho", 1]);
  expect((await paginaDoCliente(tokenA))!.bio).toBeNull();

  await salvarBio(A, cliA, bio, true);
  const p = (await paginaDoCliente(tokenA))!;
  expect(p.bio).toEqual({ versao: 1, ...bio });
  expect(p.cliente.instagram).toBe("@cafeaurora");
  expect(await listarBiosEmAndamento(A)).toHaveLength(1);
  expect(await listarBiosEmAndamento(B)).toHaveLength(0);
});

it("o cliente pede alteração, a agência muda (versão 2) e a aprovação vale só para a versão nova", async () => {
  await expect(decidirBioPeloLink(tokenA, { versao: 1, decisao: "alteracao", nome: "Ana", comentario: "" })).rejects.toThrow();
  await decidirBioPeloLink(tokenA, { versao: 1, decisao: "alteracao", nome: "Ana", comentario: "Coloque o horário" });
  let b = (await obterBio(A, cliA))!;
  expect([b.status, b.decisaoNome, b.decisaoComentario, b.decisaoVersao]).toEqual(["alteracao", "Ana", "Coloque o horário", 1]);
  expect((await paginaDoCliente(tokenA))!.bio).toBeNull();

  // Mudar o texto depois de mostrado vira versão nova, ainda em rascunho
  b = (await salvarBio(A, cliA, { ...bio, texto: `${bio.texto}\n🕗 Seg a sáb, 8h às 18h` }))!;
  expect([b.status, b.versao]).toEqual(["rascunho", 2]);
  await salvarBio(A, cliA, { ...bio, texto: b.texto }, true);

  // Resposta para a versão velha é recusada
  await expect(decidirBioPeloLink(tokenA, { versao: 1, decisao: "aprovado", nome: "Ana" })).rejects.toBeInstanceOf(ErroRegra);
  await decidirBioPeloLink(tokenA, { versao: 2, decisao: "aprovado", nome: "Ana" });
  b = (await obterBio(A, cliA))!;
  expect([b.status, b.decisaoVersao, b.decisaoComentario]).toEqual(["aprovado", 2, null]);
  // Já decidida: não aceita outra resposta
  await expect(decidirBioPeloLink(tokenA, { versao: 2, decisao: "alteracao", nome: "Ana", comentario: "x" })).rejects.toBeInstanceOf(ErroRegra);
  // Salvar sem mudar nada mantém a aprovação
  expect((await salvarBio(A, cliA, { ...bio, texto: b.texto }))!.status).toBe("aprovado");
});

it("respeita limites, papéis e agências", async () => {
  await expect(salvarBio(A, cliA, { ...bio, texto: "x".repeat(151) })).rejects.toThrow();
  await expect(salvarBio(A, cliA, { ...bio, texto: "" }, true)).rejects.toBeInstanceOf(ErroRegra);
  // Quem edita conteúdos edita a bio (atendimento e designer também)
  expect(await salvarBio({ ...A, papel: "atendimento" }, cliA, bio)).toBeTruthy();
  expect(await obterBio({ ...A, papel: "atendimento" }, cliA)).toBeTruthy();

  // Outra agência não lê nem escreve
  expect(await obterBio(B, cliA)).toBeNull();
  expect(await salvarBio(B, cliA, bio)).toBeNull();
  // O link de B não decide a bio de A
  await salvarBio(A, cliA, { ...bio, texto: "Outra" }, true);
  await expect(decidirBioPeloLink(tokenB, { versao: 3, decisao: "aprovado", nome: "Intruso" })).rejects.toBeInstanceOf(ErroRegra);
  expect((await obterBio(A, cliA))!.status).toBe("aguardando");
  await expect(
    comOrganizacao(B.organizationId, (tx) => tx.insert(biosInstagram).values({ organizationId: B.organizationId, clienteId: cliA })),
  ).rejects.toThrow();
});

it("guarda as perguntas novas do briefing", async () => {
  const c = await criarCliente(A, {
    empresa: "Loja", briefing: { objetivos: "Vender mais", beneficios: "Economiza tempo", cuidados: "Usar fotos reais", evitar: "Memes" },
  });
  expect((await obterCliente(A, c.id))!.briefing).toMatchObject({ beneficios: "Economiza tempo", cuidados: "Usar fotos reais", evitar: "Memes" });
});
