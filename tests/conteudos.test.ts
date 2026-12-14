import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { organization, user, member, clientes, conteudos } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { criarCliente, SemPermissao, type Ator } from "@/server/clientes";
import {
  atualizarConteudo, criarConteudo, criarLink, dadosParaEnvio, decidirPeloLink, enviarParaAprovacao, listarConteudos, listarLinks,
  mudarStatus, obterConteudo, paginaDoCliente, reagendarConteudo, revogarLink, ErroRegra,
} from "@/server/conteudos";

let A: Ator, B: Ator, designerA: Ator;
let clienteA: string, clienteA2: string, clienteB: string;

async function agencia(nome: string) {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  await db.insert(member).values({ organizationId: o.id, userId: u.id, role: "owner", createdAt: new Date() });
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}

const base = (clienteId: string, extra = {}) => ({
  clienteId, titulo: "Lançamento do café gelado", formato: "Reels" as const, canal: "instagram" as const,
  data: "2026-12-10", hora: "18:00", legenda: "Versão 1", ...extra,
});

beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${conteudos}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
  designerA = { ...A, papel: "designer" };
  clienteA = (await criarCliente(A, { empresa: "Café A" })).id;
  clienteA2 = (await criarCliente(A, { empresa: "Outro cliente A" })).id;
  clienteB = (await criarCliente(B, { empresa: "Clínica B" })).id;
});

afterAll(() => pool.end());

describe("conteúdos e isolamento", () => {
  it("cria e lista só da própria organização", async () => {
    await criarConteudo(A, base(clienteA));
    await criarConteudo(B, base(clienteB, { titulo: "Conteúdo da B" }));
    expect((await listarConteudos(A)).map((c) => c.titulo)).toEqual(["Lançamento do café gelado"]);
    expect((await listarConteudos(B)).map((c) => c.titulo)).toEqual(["Conteúdo da B"]);
  });

  it("não deixa criar conteúdo para cliente de outra organização", async () => {
    await expect(criarConteudo(A, base(clienteB))).rejects.toThrow();
  });

  it("não abre conteúdo de outra organização", async () => {
    const [deB] = await listarConteudos(B);
    expect(await obterConteudo(A, deB.id)).toBeNull();
    expect(await atualizarConteudo(A, deB.id, base(clienteA))).toBeNull();
  });

  it("designer edita mas não cria", async () => {
    const [c] = await listarConteudos(A);
    await expect(criarConteudo(designerA, base(clienteA))).rejects.toBeInstanceOf(SemPermissao);
    expect((await atualizarConteudo(designerA, c.id, base(clienteA, { legenda: "Ajuste do designer" })))?.conteudo.legenda).toBe("Ajuste do designer");
  });
});

describe("versões e aprovação", () => {
  it("antes de enviar, editar não cria versão", async () => {
    const c = await criarConteudo(A, base(clienteA, { titulo: "Peça de versão" }));
    const r = await atualizarConteudo(A, c.id, base(clienteA, { titulo: "Peça de versão", legenda: "Mudei antes de enviar" }));
    expect(r?.conteudo.versao).toBe(1);
    const enviado = await enviarParaAprovacao(A, c.id);
    expect(enviado?.status).toBe("aguardando");
    expect(enviado?.versaoEnviada).toBe(1);
  });

  it("fluxo completo pelo link: pedir alteração, nova versão, aprovar", async () => {
    const c = await criarConteudo(A, base(clienteA, { titulo: "Fluxo completo" }));
    await enviarParaAprovacao(A, c.id);
    const link = await criarLink(A, clienteA);

    let pagina = await paginaDoCliente(link.token);
    const peca = pagina!.pecas.find((p) => p.id === c.id)!;
    expect(peca.versao).toBe(1);
    expect(peca.dados.legenda).toBe("Versão 1");

    // Pedir alteração exige comentário
    await expect(decidirPeloLink(link.token, { conteudoId: c.id, versao: 1, decisao: "alteracao", nome: "Renata" })).rejects.toThrow();
    expect((await decidirPeloLink(link.token, { conteudoId: c.id, versao: 1, decisao: "alteracao", nome: "Renata", comentario: "Troque a música" })).status).toBe("alteracao");

    // Equipe ajusta: nasce a versão 2, que ainda não foi enviada
    const ajustado = await atualizarConteudo(A, c.id, base(clienteA, { titulo: "Fluxo completo", legenda: "Versão 2" }));
    expect(ajustado?.conteudo.versao).toBe(2);
    expect(ajustado?.conteudo.status).toBe("alteracao");
    await enviarParaAprovacao(A, c.id);

    // Decidir sobre a versão antiga é recusado
    await expect(decidirPeloLink(link.token, { conteudoId: c.id, versao: 1, decisao: "aprovado", nome: "Renata" })).rejects.toBeInstanceOf(ErroRegra);

    pagina = await paginaDoCliente(link.token);
    const p2 = pagina!.pecas.find((p) => p.id === c.id)!;
    expect(p2.versao).toBe(2);
    expect(p2.dados.legenda).toBe("Versão 2");
    expect(p2.comentarios.map((x) => x.texto)).toContain("Troque a música");

    expect((await decidirPeloLink(link.token, { conteudoId: c.id, versao: 2, decisao: "aprovado", nome: "Renata" })).status).toBe("aprovado");
    const final = await obterConteudo(A, c.id);
    expect(final?.decisoes.map((d) => `${d.decisao}:v${d.versao}:${d.nome}`)).toEqual(["aprovado:v2:Renata", "alteracao:v1:Renata"]);
    expect(final?.versoes.map((v) => v.numero)).toEqual([2, 1]);
  });

  it("mudar um conteúdo aprovado manda de volta para aprovação", async () => {
    const c = await criarConteudo(A, base(clienteA, { titulo: "Aprovado e alterado" }));
    await enviarParaAprovacao(A, c.id);
    const link = await criarLink(A, clienteA);
    await decidirPeloLink(link.token, { conteudoId: c.id, versao: 1, decisao: "aprovado", nome: "Renata" });

    const r = await reagendarConteudo(A, c.id, "2026-12-12");
    expect(r?.reenviado).toBe(true);
    expect(r?.conteudo.status).toBe("aguardando");
    expect(r?.conteudo.versao).toBe(2);
    expect(r?.conteudo.versaoEnviada).toBe(2);
  });

  it("checklist e status interno não criam versão", async () => {
    const c = await criarConteudo(A, base(clienteA, { titulo: "Sem versão", checklist: [{ item: "Arte", feito: false }] }));
    await enviarParaAprovacao(A, c.id);
    const r = await atualizarConteudo(A, c.id, base(clienteA, { titulo: "Sem versão", checklist: [{ item: "Arte", feito: true }] }));
    expect(r?.conteudo.versao).toBe(1);
    expect(r?.reenviado).toBe(false);
  });

  it("aprovação marcada pela equipe fica no histórico", async () => {
    const c = await criarConteudo(A, base(clienteA, { titulo: "Aprovado no WhatsApp" }));
    await mudarStatus(A, c.id, "aprovado");
    const d = (await obterConteudo(A, c.id))!.decisoes[0];
    expect(d.origem).toBe("equipe");
    expect(d.nome).toBe("Dono A");
  });
});

describe("link público", () => {
  it("só mostra conteúdos do cliente do link e aguardando aprovação", async () => {
    const outro = await criarConteudo(A, base(clienteA2, { titulo: "De outro cliente" }));
    await enviarParaAprovacao(A, outro.id);
    const rascunho = await criarConteudo(A, base(clienteA, { titulo: "Rascunho interno" }));
    const link = await criarLink(A, clienteA);
    const titulos = (await paginaDoCliente(link.token))!.pecas.map((p) => p.dados.titulo);
    expect(titulos).not.toContain("De outro cliente");
    expect(titulos).not.toContain("Rascunho interno");
    // E não decide sobre conteúdo de outro cliente usando este link
    await expect(decidirPeloLink(link.token, { conteudoId: outro.id, versao: 1, decisao: "aprovado", nome: "X Y" })).rejects.toBeInstanceOf(ErroRegra);
    expect(rascunho.status).toBe("ideia");
  });

  it("comentários internos nunca aparecem para o cliente", async () => {
    const { comentarInterno } = await import("@/server/conteudos");
    const c = await criarConteudo(A, base(clienteA, { titulo: "Com comentário interno" }));
    await comentarInterno(A, c.id, "Cliente é exigente, caprichar");
    await enviarParaAprovacao(A, c.id);
    const link = await criarLink(A, clienteA);
    const peca = (await paginaDoCliente(link.token))!.pecas.find((p) => p.id === c.id)!;
    expect(peca.comentarios).toHaveLength(0);
  });

  it("link revogado, expirado ou inventado não abre", async () => {
    const link = await criarLink(A, clienteA);
    expect(await revogarLink(B, link.id)).toBe(false); // outra agência não revoga
    expect(await paginaDoCliente(link.token)).not.toBeNull();
    expect(await revogarLink(A, link.id)).toBe(true);
    expect(await paginaDoCliente(link.token)).toBeNull();
    expect(await paginaDoCliente("token-inventado-que-nao-existe-123")).toBeNull();
    await db.execute(sql`UPDATE links_aprovacao SET expira_em = now() - interval '1 day'`);
    expect((await listarLinks(A)).length).toBe(0);
  });

  it("listagem de links não vaza entre organizações", async () => {
    await criarLink(B, clienteB);
    const deA = await listarLinks(A);
    expect(deA.every((l) => l.l.organizationId === A.organizationId)).toBe(true);
  });

  it("o banco bloqueia conteúdos sem organização definida (RLS)", async () => {
    const n = await db.transaction(async (tx) => {
      await tx.execute(sql`SET LOCAL ROLE pauta_app`);
      return tx.$count(conteudos);
    });
    expect(n).toBe(0);
    const soA = await comOrganizacao(A.organizationId, (tx) => tx.select().from(conteudos));
    expect(soA.every((c) => c.organizationId === A.organizationId)).toBe(true);
  });
});

describe("dados para o WhatsApp", () => {
  it("aproveita o link do cliente, cria um quando falta e respeita a organização", async () => {
    const cli = await criarCliente(A, { empresa: "Loja Zap", responsavel: "Rita", whatsapp: "(48) 99999-9999" });
    const c = await criarConteudo(A, base(cli.id));
    await expect(dadosParaEnvio(A, c.id)).rejects.toBeInstanceOf(ErroRegra);
    await enviarParaAprovacao(A, c.id);
    const d = await dadosParaEnvio(A, c.id);
    expect(d).toMatchObject({ cliente: "Loja Zap", responsavel: "Rita", telefone: "(48) 99999-9999", total: 1, agencia: "A" });
    expect((await paginaDoCliente(d!.token))?.pecas.map((p) => p.id)).toEqual([c.id]);
    expect((await dadosParaEnvio(A, c.id))?.token).toBe(d!.token);
    expect(await dadosParaEnvio(B, c.id)).toBeNull();
    await expect(dadosParaEnvio(designerA, c.id)).rejects.toBeInstanceOf(SemPermissao);
    await revogarLink(A, (await listarLinks(A)).find((l) => l.l.token === d!.token)!.l.id);
    expect((await dadosParaEnvio(A, c.id))?.token).not.toBe(d!.token);
  });
});
