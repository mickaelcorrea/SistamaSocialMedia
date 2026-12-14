import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";

// O R2 é trocado por uma memória: aqui o que interessa são as regras
const guardados = new Map<string, { tipo: string; tamanho: number }>();
vi.mock("@/server/arquivos", () => ({
  arquivosConfigurados: () => true,
  pastaDe: (o: string, c: string) => `arquivos/${o}/${c}/`,
  urlDeEnvio: async (chave: string) => `https://envio/${chave}`,
  paraVista: async (ms?: { id: string; nome: string; tipo: string; chave: string }[]) =>
    (ms ?? []).map((m) => ({ id: m.id, nome: m.nome, tipo: m.tipo, url: `https://leitura/${m.chave}` })),
  conferirArquivo: async (chave: string) => guardados.get(chave) ?? null,
  apagarArquivos: async (chaves: string[]) => chaves.forEach((c) => guardados.delete(c)),
}));

import { db, pool } from "@/db";
import { clientes, conteudos, member, organization, user } from "@/db/schema";
import { criarCliente, type Ator } from "@/server/clientes";
import {
  anexarMidias, criarConteudo, criarLink, decidirPeloLink, enviarParaAprovacao, excluirConteudo, obterConteudo, paginaDoCliente,
  prepararEnvio, removerMidia,
} from "@/server/conteudos";

let A: Ator, B: Ator, clienteA: string, conteudoId: string;

async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  await db.insert(member).values({ organizationId: o.id, userId: u.id, role: "owner", createdAt: new Date() });
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}

async function enviar(nome = "arte.png", tipo = "image/png", tamanho = 1000) {
  const [e] = (await prepararEnvio(A, conteudoId, [{ nome, tipo, tamanho }]))!;
  guardados.set(e.chave, { tipo, tamanho });
  return { chave: e.chave, nome };
}

beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${conteudos}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
  clienteA = (await criarCliente(A, { empresa: "Café A" })).id;
});
beforeEach(async () => {
  guardados.clear();
  conteudoId = (await criarConteudo(A, { clienteId: clienteA, titulo: "Com arte" })).id;
});
afterAll(() => pool.end());

describe("imagens e vídeos", () => {
  it("recusa tipo e tamanho fora do permitido", async () => {
    await expect(prepararEnvio(A, conteudoId, [{ nome: "x.svg", tipo: "image/svg+xml", tamanho: 10 }])).rejects.toThrow("não é aceito");
    await expect(prepararEnvio(A, conteudoId, [{ nome: "x.png", tipo: "image/png", tamanho: 21 * 1024 * 1024 }])).rejects.toThrow("limite");
  });

  it("confere o arquivo real, não o que o navegador disse", async () => {
    const e = await enviar();
    guardados.set(e.chave, { tipo: "text/html", tamanho: 1000 });
    await expect(anexarMidias(A, conteudoId, [e])).rejects.toThrow("não é aceito");
    expect(guardados.has(e.chave)).toBe(false);
  });

  it("outra agência não envia, não anexa e não usa arquivo alheio", async () => {
    expect(await prepararEnvio(B, conteudoId, [{ nome: "a.png", tipo: "image/png", tamanho: 10 }])).toBeNull();
    const e = await enviar();
    await expect(anexarMidias(B, conteudoId, [e])).rejects.toThrow("inválido");
    const outro = (await criarConteudo(A, { clienteId: clienteA, titulo: "Outro" })).id;
    await expect(anexarMidias(A, outro, [e])).rejects.toThrow("inválido");
  });

  it("sem papel não pode, designer pode", async () => {
    const e = await enviar();
    await expect(anexarMidias({ ...A, papel: "" }, conteudoId, [e])).rejects.toThrow("permissão");
    expect((await anexarMidias({ ...A, papel: "designer" }, conteudoId, [e]))?.conteudo.midias).toHaveLength(1);
  });

  it("trocar a arte depois de aprovada gera versão nova e volta para o cliente", async () => {
    await anexarMidias(A, conteudoId, [await enviar("v1.png")]);
    await enviarParaAprovacao(A, conteudoId);
    const link = await criarLink(A, clienteA);
    await decidirPeloLink(link.token, { conteudoId, versao: 1, decisao: "aprovado", nome: "Renata" });

    const r = await anexarMidias(A, conteudoId, [await enviar("v2.png"), await enviar("v3.png")]);
    expect(r?.reenviado).toBe(true);
    expect(r?.conteudo).toMatchObject({ versao: 2, status: "aguardando" });

    const peca = (await paginaDoCliente(link.token))!.pecas.find((p) => p.id === conteudoId)!;
    expect(peca.midias.map((m) => m.nome)).toEqual(["v1.png", "v2.png", "v3.png"]);
    expect(peca.dados).not.toHaveProperty("midias");
  });

  it("remover apaga o arquivo, menos quando o cliente já viu", async () => {
    const a = await enviar("a.png");
    const c1 = (await anexarMidias(A, conteudoId, [a]))!.conteudo;
    await removerMidia(A, conteudoId, c1.midias[0].id);
    expect(guardados.has(a.chave)).toBe(false);

    const b = await enviar("b.png");
    const c2 = (await anexarMidias(A, conteudoId, [b]))!.conteudo;
    await enviarParaAprovacao(A, conteudoId);
    await removerMidia(A, conteudoId, c2.midias[0].id);
    expect(guardados.has(b.chave)).toBe(true);
    expect((await obterConteudo(A, conteudoId))?.midias).toEqual([]);

    await excluirConteudo(A, conteudoId);
    expect(guardados.has(b.chave)).toBe(false);
  });
});
