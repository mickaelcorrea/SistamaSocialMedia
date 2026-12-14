import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { arquivos, clientes, member, organization, tarefas, user } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { criarCliente, excluirCliente, SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import { atualizarTarefa, criarTarefa, excluirTarefa, listarTarefas, moverTarefa } from "@/server/tarefas";
import { baixarArquivo, excluirArquivo, listarArquivos, prepararArquivos, registrarArquivos } from "@/server/biblioteca";
import { arquivosConfigurados } from "@/server/arquivos";
import { pastaSugerida, problemaNoArquivoLivre, tipoDe } from "@/lib/arquivo-ui";

let A: Ator, B: Ator, designerA: Ator, cliA: string, cliB: string;

async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  await db.insert(member).values({ organizationId: o.id, userId: u.id, role: "owner", createdAt: new Date() });
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}

beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${tarefas}, ${arquivos}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
  designerA = { ...A, papel: "designer" };
  cliA = (await criarCliente(A, { empresa: "Café A" })).id;
  cliB = (await criarCliente(B, { empresa: "Clínica B" })).id;
});
afterAll(() => pool.end());

describe("tarefas", () => {
  it("cria, edita, move e exclui", async () => {
    const t = await criarTarefa(A, { titulo: "Gravar reels", clienteId: cliA, responsavelId: A.userId, prazo: "2026-12-20", prioridade: "alta" });
    await criarTarefa(designerA, { titulo: "Organizar pastas" });
    expect((await listarTarefas(A)).map((x) => [x.titulo, x.clienteNome])).toEqual([["Gravar reels", "Café A"], ["Organizar pastas", null]]);
    expect(await listarTarefas(A, { clienteId: cliA })).toHaveLength(1);
    expect((await atualizarTarefa(A, t.id, { titulo: "Gravar dois reels" }))?.clienteId).toBeNull();
    expect((await moverTarefa(A, t.id, "feito"))?.status).toBe("feito");
    expect(await excluirTarefa(A, t.id)).toBe(true);
  });

  it("não mistura organizações", async () => {
    const t = await criarTarefa(B, { titulo: "Da B", clienteId: cliB });
    expect((await listarTarefas(A)).some((x) => x.id === t.id)).toBe(false);
    expect(await moverTarefa(A, t.id, "feito")).toBeNull();
    expect(await excluirTarefa(A, t.id)).toBe(false);
    await expect(criarTarefa(A, { titulo: "Cliente alheio", clienteId: cliB })).rejects.toThrow();
    await expect(criarTarefa(A, { titulo: "Pessoa alheia", responsavelId: B.userId })).rejects.toBeInstanceOf(ErroRegra);
  });
});

describe("arquivos", () => {
  it("aceita pela extensão e sugere a pasta", () => {
    expect(tipoDe("Marca.OTF")).toBe("font/otf");
    expect(problemaNoArquivoLivre({ nome: "virus.exe", tamanho: 10 })).toMatch(/não é aceito/);
    expect(problemaNoArquivoLivre({ nome: "grande.zip", tamanho: 301 * 1024 * 1024 })).toMatch(/limite/);
    expect(pastaSugerida("filme.mov")).toBe("Vídeos");
  });

  it("não mistura organizações e respeita o papel", async () => {
    const [a] = await comOrganizacao(A.organizationId, (tx) =>
      tx.insert(arquivos).values({ organizationId: A.organizationId, clienteId: cliA, pasta: "Fotos", nome: "x.pdf", chave: "teste/nao-existe.pdf", tipo: "application/pdf", tamanho: 1 }).returning());
    expect(await listarArquivos(B)).toHaveLength(0);
    expect(await baixarArquivo(B, a.id)).toBeNull();
    expect(await excluirArquivo(B, a.id)).toBe(false);
    await expect(excluirArquivo(designerA, a.id)).rejects.toBeInstanceOf(SemPermissao);
    await expect(prepararArquivos(A, cliB, [{ nome: "a.png", tamanho: 5 }])).rejects.toBeInstanceOf(ErroRegra);
    await expect(registrarArquivos(A, cliA, [{ chave: "teste/outra/x.png", nome: "x.png", pasta: "Fotos" }])).rejects.toBeInstanceOf(ErroRegra);
  });

  it.runIf(arquivosConfigurados())("envia, baixa com o nome original e apaga junto com o cliente", async () => {
    const cli = (await criarCliente(A, { empresa: "Com arquivos" })).id;
    const corpo = "fonte de teste";
    const nome = "Manual da marca (v2) ção.otf";
    const [e] = await prepararArquivos(A, cli, [{ nome, tamanho: corpo.length }]);
    expect((await fetch(e.url, { method: "PUT", body: corpo, headers: { "content-type": e.tipo } })).status).toBe(200);
    await registrarArquivos(A, cli, [{ chave: e.chave, nome, pasta: "Identidade visual" }]);
    const [a] = await listarArquivos(A, { clienteId: cli });
    expect(a).toMatchObject({ nome, tipo: "font/otf", tamanho: corpo.length });
    const url = (await baixarArquivo(A, a.id))!;
    const r = await fetch(url);
    expect(await r.text()).toBe(corpo);
    expect(decodeURIComponent(r.headers.get("content-disposition")!)).toContain(nome);
    expect(await excluirCliente(A, cli)).toBe(true);
    expect((await fetch(url)).status).toBe(404);
  });
});
