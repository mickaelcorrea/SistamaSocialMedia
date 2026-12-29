import { bioAguardando } from "./bios";
import { and, asc, desc, eq, gte, lte, ilike, inArray, isNull, gt, or, type SQL } from "drizzle-orm";
import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import {
  CANAIS, FORMATOS, STATUS_CONTEUDO, clientes, comentarios, conteudoVersoes, conteudos, decisoes, linksAprovacao,
  organization, user, type Conteudo, type ConteudoVisivel, type Midia, type StatusConteudo,
} from "@/db/schema";
import { comOrganizacao, type Tx } from "@/db/tenant";
import { pode } from "@/lib/permissions";
import { MAX_MIDIAS, TIPOS_MIDIA, problemaNoArquivo, type MidiaVista } from "@/lib/midia";
import { apagarArquivos, arquivosConfigurados, conferirArquivo, paraVista, pastaDe, urlDeEnvio } from "./arquivos";
import type { DadosEnvio } from "@/lib/whatsapp";
import { SemPermissao, type Ator } from "./clientes";

/*
  Regras de versão e aprovação
  ----------------------------
  - "versao" é a versão atual; "versaoEnviada" é a última que o cliente recebeu.
  - Mudar algo que o cliente vê (título, legenda, data...) depois do envio cria uma versão nova.
  - Se o conteúdo já estava com o cliente (aguardando) ou aprovado/agendado, a versão nova
    volta automaticamente para aprovação: aprovação antiga não vale para conteúdo alterado.
  - O cliente só consegue decidir sobre a versão que está vendo. Toda decisão fica registrada
    com nome, data, horário e versão.
*/

export class ErroRegra extends Error {}

const VISIVEIS = ["titulo", "formato", "canal", "data", "hora", "legenda", "hashtags", "cta", "midias"] as const;

export const conteudoSchema = z.object({
  clienteId: z.uuid("Escolha o cliente"),
  titulo: z.string().trim().min(2, "Dê um título ao conteúdo").max(160),
  formato: z.enum(FORMATOS).default("Post"),
  canal: z.enum(CANAIS).default("instagram"),
  data: z.union([z.literal(""), z.iso.date()]).default(""),
  hora: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]).default(""),
  pilar: z.string().trim().max(60).default(""),
  funil: z.enum(["Topo", "Meio", "Fundo"]).default("Topo"),
  legenda: z.string().max(2200, "A legenda passou de 2.200 caracteres").default(""),
  hashtags: z.string().trim().max(500).default(""),
  cta: z.string().trim().max(200).default(""),
  responsavelId: z.union([z.literal(""), z.uuid()]).default(""),
  checklist: z.array(z.object({ item: z.string().trim().min(1).max(120), feito: z.boolean() })).max(30).default([]),
});
export type ConteudoEntrada = z.input<typeof conteudoSchema>;

function visivel(c: Pick<Conteudo, (typeof VISIVEIS)[number]>): ConteudoVisivel {
  return { titulo: c.titulo, formato: c.formato, canal: c.canal, data: c.data, hora: c.hora, legenda: c.legenda, hashtags: c.hashtags, cta: c.cta, midias: c.midias };
}

function exigir(ator: Ator, acao: "read" | "create" | "update" | "delete") {
  if (!pode(ator.papel, "conteudo", acao)) throw new SemPermissao();
}

async function nomeDe(tx: Tx, userId: string) {
  const [u] = await tx.select({ nome: user.name }).from(user).where(eq(user.id, userId)).limit(1);
  return u?.nome ?? "Equipe";
}

// ------------------------------------------------------------------ leitura

export type ConteudoLista = Conteudo & { clienteNome: string; clienteCor: string };

export async function listarConteudos(
  ator: Ator,
  f: { de?: string; ate?: string; clienteId?: string; status?: string; canal?: string; semData?: boolean } = {},
): Promise<ConteudoLista[]> {
  exigir(ator, "read");
  return comOrganizacao(ator.organizationId, async (tx) => {
    const conds: SQL[] = [];
    if (f.semData) conds.push(isNull(conteudos.data));
    if (f.de) conds.push(gte(conteudos.data, f.de));
    if (f.ate) conds.push(lte(conteudos.data, f.ate));
    if (f.clienteId && z.uuid().safeParse(f.clienteId).success) conds.push(eq(conteudos.clienteId, f.clienteId));
    if (f.status && (STATUS_CONTEUDO as readonly string[]).includes(f.status)) conds.push(eq(conteudos.status, f.status as StatusConteudo));
    if (f.canal) conds.push(eq(conteudos.canal, f.canal));
    const linhas = await tx
      .select({ c: conteudos, clienteNome: clientes.empresa, clienteCor: clientes.cor })
      .from(conteudos)
      .innerJoin(clientes, eq(clientes.id, conteudos.clienteId))
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(asc(conteudos.data), asc(conteudos.hora), asc(conteudos.createdAt));
    return linhas.map((l) => ({ ...l.c, clienteNome: l.clienteNome, clienteCor: l.clienteCor }));
  });
}

export async function contarAguardando(organizationId: string) {
  return comOrganizacao(organizationId, (tx) => tx.$count(conteudos, eq(conteudos.status, "aguardando")));
}

export async function obterConteudo(ator: Ator, id: string) {
  exigir(ator, "read");
  if (!z.uuid().safeParse(id).success) return null;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [linha] = await tx
      .select({ c: conteudos, cliente: clientes })
      .from(conteudos)
      .innerJoin(clientes, eq(clientes.id, conteudos.clienteId))
      .where(eq(conteudos.id, id))
      .limit(1);
    if (!linha) return null;
    const [versoes, coments, decs] = await Promise.all([
      tx
        .select({ numero: conteudoVersoes.numero, dados: conteudoVersoes.dados, autor: user.name, quando: conteudoVersoes.createdAt })
        .from(conteudoVersoes)
        .leftJoin(user, eq(user.id, conteudoVersoes.autorId))
        .where(eq(conteudoVersoes.conteudoId, id))
        .orderBy(desc(conteudoVersoes.numero)),
      tx.select().from(comentarios).where(eq(comentarios.conteudoId, id)).orderBy(asc(comentarios.createdAt)),
      tx.select().from(decisoes).where(eq(decisoes.conteudoId, id)).orderBy(desc(decisoes.createdAt)),
    ]);
    return { ...linha.c, cliente: linha.cliente, versoes, comentarios: coments, decisoes: decs };
  });
}

// ------------------------------------------------------------------ escrita

function paraBanco(d: z.output<typeof conteudoSchema>) {
  return {
    clienteId: d.clienteId,
    titulo: d.titulo,
    formato: d.formato,
    canal: d.canal,
    data: d.data || null,
    hora: d.hora || null,
    pilar: d.pilar,
    funil: d.funil,
    legenda: d.legenda,
    hashtags: d.hashtags,
    cta: d.cta,
    responsavelId: d.responsavelId || null,
    checklist: d.checklist,
  };
}

export async function criarConteudo(ator: Ator, entrada: ConteudoEntrada & { status?: StatusConteudo }) {
  exigir(ator, "create");
  const d = conteudoSchema.parse(entrada);
  const status = entrada.status && entrada.status !== "aguardando" ? entrada.status : "ideia";
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [novo] = await tx
      .insert(conteudos)
      .values({ ...paraBanco(d), status, organizationId: ator.organizationId, criadoPor: ator.userId })
      .returning();
    return novo;
  });
}

/** Grava a versão atual como a que o cliente vai ver e coloca o conteúdo em aprovação. */
async function enviar(tx: Tx, ator: Ator, c: Conteudo) {
  if (c.versaoEnviada !== c.versao) {
    await tx.insert(conteudoVersoes).values({
      organizationId: ator.organizationId,
      conteudoId: c.id,
      numero: c.versao,
      dados: visivel(c),
      autorId: ator.userId,
    });
  }
  const [r] = await tx
    .update(conteudos)
    .set({ status: "aguardando", versaoEnviada: c.versao })
    .where(eq(conteudos.id, c.id))
    .returning();
  return r;
}

async function aplicarMudanca(tx: Tx, ator: Ator, atual: Conteudo, novos: Partial<Conteudo>) {
  const mudouVisivel = VISIVEIS.some((k) => k in novos && JSON.stringify(novos[k] ?? null) !== JSON.stringify(atual[k] ?? null));
  let versao = atual.versao;
  // Já foi para o cliente e mudou algo que ele vê: nasce uma versão nova
  if (mudouVisivel && atual.versaoEnviada === atual.versao) versao = atual.versao + 1;

  const [salvo] = await tx.update(conteudos).set({ ...novos, versao }).where(eq(conteudos.id, atual.id)).returning();

  // Aprovação antiga não vale para conteúdo alterado: volta para o cliente
  if (versao !== atual.versao && ["aguardando", "aprovado", "agendado"].includes(atual.status)) {
    return { conteudo: await enviar(tx, ator, salvo), reenviado: true };
  }
  return { conteudo: salvo, reenviado: false };
}

async function carregar(tx: Tx, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [c] = await tx.select().from(conteudos).where(eq(conteudos.id, id)).limit(1).for("update");
  return c ?? null;
}

export async function atualizarConteudo(ator: Ator, id: string, entrada: ConteudoEntrada) {
  exigir(ator, "update");
  const d = conteudoSchema.parse(entrada);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const atual = await carregar(tx, id);
    if (!atual) return null;
    return aplicarMudanca(tx, ator, atual, paraBanco(d));
  });
}

export async function reagendarConteudo(ator: Ator, id: string, data: string) {
  exigir(ator, "update");
  if (!z.iso.date().safeParse(data).success) throw new ErroRegra("Data inválida");
  return comOrganizacao(ator.organizationId, async (tx) => {
    const atual = await carregar(tx, id);
    if (!atual) return null;
    return aplicarMudanca(tx, ator, atual, { data });
  });
}

export async function alternarChecklist(ator: Ator, id: string, indice: number) {
  exigir(ator, "update");
  return comOrganizacao(ator.organizationId, async (tx) => {
    const atual = await carregar(tx, id);
    if (!atual || !atual.checklist[indice]) return null;
    const checklist = atual.checklist.map((x, i) => (i === indice ? { ...x, feito: !x.feito } : x));
    const [r] = await tx.update(conteudos).set({ checklist }).where(eq(conteudos.id, id)).returning();
    return r;
  });
}

export async function mudarStatus(ator: Ator, id: string, status: StatusConteudo) {
  exigir(ator, "update");
  if (!STATUS_CONTEUDO.includes(status)) throw new ErroRegra("Status inválido");
  return comOrganizacao(ator.organizationId, async (tx) => {
    const atual = await carregar(tx, id);
    if (!atual) return null;
    if (atual.status === status) return atual;
    if (status === "aguardando") return enviar(tx, ator, atual);

    const [r] = await tx.update(conteudos).set({ status }).where(eq(conteudos.id, id)).returning();
    // Aprovação marcada pela equipe (ex.: cliente aprovou por telefone) também fica no histórico
    if (status === "aprovado") {
      await tx.insert(decisoes).values({
        organizationId: ator.organizationId,
        conteudoId: id,
        versao: atual.versao,
        decisao: "aprovado",
        nome: await nomeDe(tx, ator.userId),
        origem: "equipe",
        comentario: "Aprovação registrada pela equipe",
      });
    }
    return r;
  });
}

export async function enviarParaAprovacao(ator: Ator, id: string) {
  return mudarStatus(ator, id, "aguardando");
}

export async function excluirConteudo(ator: Ator, id: string) {
  exigir(ator, "delete");
  if (!z.uuid().safeParse(id).success) return false;
  const chaves = await comOrganizacao(ator.organizationId, async (tx) => {
    const antigas = await chavesDasVersoes(tx, id);
    const r = await tx.delete(conteudos).where(eq(conteudos.id, id)).returning({ midias: conteudos.midias });
    return r.length ? [...new Set([...antigas, ...r[0].midias.map((m) => m.chave)])] : null;
  });
  if (!chaves) return false;
  await apagarArquivos(chaves);
  return true;
}

// ------------------------------------------------------------------ imagens e vídeos

async function chavesDasVersoes(tx: Tx, conteudoId: string) {
  const vs = await tx.select({ dados: conteudoVersoes.dados }).from(conteudoVersoes).where(eq(conteudoVersoes.conteudoId, conteudoId));
  return vs.flatMap((v) => (v.dados.midias ?? []).map((m) => m.chave));
}

const pedidoSchema = z.object({ nome: z.string().trim().min(1).max(200), tipo: z.string(), tamanho: z.number().int() });

/** Passo 1: confere a permissão e devolve os endereços para o navegador enviar os arquivos. */
export async function prepararEnvio(ator: Ator, id: string, arquivos: z.input<typeof pedidoSchema>[]) {
  exigir(ator, "update");
  if (!arquivosConfigurados()) throw new ErroRegra("O envio de arquivos ainda não foi ligado neste sistema.");
  const lista = z.array(pedidoSchema).min(1).max(MAX_MIDIAS).parse(arquivos);
  for (const a of lista) {
    const problema = problemaNoArquivo(a);
    if (problema) throw new ErroRegra(problema);
  }
  const atual = await comOrganizacao(ator.organizationId, (tx) => carregar(tx, id));
  if (!atual) return null;
  if (atual.midias.length + lista.length > MAX_MIDIAS) throw new ErroRegra(`Cada conteúdo aceita até ${MAX_MIDIAS} arquivos.`);

  return Promise.all(
    lista.map(async (a) => {
      const chave = `${pastaDe(ator.organizationId, id)}${randomUUID()}.${TIPOS_MIDIA[a.tipo].ext}`;
      return { chave, url: await urlDeEnvio(chave, a.tipo, a.tamanho) };
    }),
  );
}

/** Passo 2: confere no R2 o que chegou e anexa tudo de uma vez (gera no máximo uma versão nova). */
export async function anexarMidias(ator: Ator, id: string, enviados: { chave: string; nome: string }[]) {
  exigir(ator, "update");
  const lista = z.array(z.object({ chave: z.string().max(300), nome: z.string().trim().min(1).max(200) })).min(1).max(MAX_MIDIAS).parse(enviados);
  const pasta = pastaDe(ator.organizationId, id);
  const novas: Midia[] = [];
  for (const { chave, nome } of lista) {
    // A chave vem do navegador: só vale se for da pasta deste conteúdo, nesta organização
    if (!chave.startsWith(pasta) || !/^[0-9a-f-]{36}\.[a-z0-9]{3,4}$/.test(chave.slice(pasta.length))) throw new ErroRegra("Arquivo inválido.");
    const real = await conferirArquivo(chave);
    if (!real) throw new ErroRegra(`“${nome}” não chegou ao servidor. Tente enviar de novo.`);
    const problema = problemaNoArquivo({ nome, ...real });
    if (problema) {
      await apagarArquivos([chave]);
      throw new ErroRegra(problema);
    }
    novas.push({ id: randomUUID(), chave, nome, ...real });
  }
  return comOrganizacao(ator.organizationId, async (tx) => {
    const atual = await carregar(tx, id);
    if (!atual) return null;
    const ja = new Set(atual.midias.map((m) => m.chave));
    const midias = [...atual.midias, ...novas.filter((m) => !ja.has(m.chave))];
    if (midias.length > MAX_MIDIAS) throw new ErroRegra(`Cada conteúdo aceita até ${MAX_MIDIAS} arquivos.`);
    return aplicarMudanca(tx, ator, atual, { midias });
  });
}

export async function removerMidia(ator: Ator, id: string, midiaId: string) {
  exigir(ator, "update");
  const r = await comOrganizacao(ator.organizationId, async (tx) => {
    const atual = await carregar(tx, id);
    const alvo = atual?.midias.find((m) => m.id === midiaId);
    if (!atual || !alvo) return null;
    const resultado = await aplicarMudanca(tx, ator, atual, { midias: atual.midias.filter((m) => m.id !== midiaId) });
    // Se o cliente já viu o arquivo em alguma versão, ele fica guardado no histórico
    const noHistorico = (await chavesDasVersoes(tx, id)).includes(alvo.chave);
    return { ...resultado, apagar: noHistorico ? [] : [alvo.chave] };
  });
  if (r) await apagarArquivos(r.apagar);
  return r;
}

export async function comentarInterno(ator: Ator, id: string, texto: string) {
  exigir(ator, "read");
  const t = z.string().trim().min(1).max(2000).parse(texto);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const atual = await carregar(tx, id);
    if (!atual) return null;
    const [c] = await tx
      .insert(comentarios)
      .values({
        organizationId: ator.organizationId,
        conteudoId: id,
        versao: atual.versao,
        interno: true,
        autorId: ator.userId,
        autorNome: await nomeDe(tx, ator.userId),
        texto: t,
      })
      .returning();
    return c;
  });
}

export type FiltroDecisoes = {
  clienteId?: string;
  decisao?: string;
  origem?: string;
  /** Últimos N dias. 0 ou vazio = tudo */
  dias?: number;
  busca?: string;
  limite?: number;
};

/** Histórico de decisões com filtros. Devolve uma linha a mais que o limite para saber se há mais. */
export async function listarDecisoes(ator: Ator, f: FiltroDecisoes | number = {}) {
  exigir(ator, "read");
  const filtro = typeof f === "number" ? { limite: f } : f;
  const limite = Math.min(Math.max(filtro.limite ?? 30, 1), 500);
  const conds: SQL[] = [];
  if (filtro.clienteId && z.uuid().safeParse(filtro.clienteId).success) conds.push(eq(conteudos.clienteId, filtro.clienteId));
  if (filtro.decisao === "aprovado" || filtro.decisao === "alteracao" || filtro.decisao === "reprovado") conds.push(eq(decisoes.decisao, filtro.decisao));
  if (filtro.origem === "link" || filtro.origem === "equipe") conds.push(eq(decisoes.origem, filtro.origem));
  if (filtro.dias && filtro.dias > 0) conds.push(gte(decisoes.createdAt, new Date(Date.now() - filtro.dias * 86_400_000)));
  const busca = filtro.busca?.trim().slice(0, 100);
  if (busca) {
    const q = `%${busca.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
    conds.push(or(ilike(conteudos.titulo, q), ilike(decisoes.nome, q), ilike(decisoes.comentario, q))!);
  }
  return comOrganizacao(ator.organizationId, (tx) =>
    tx
      .select({ d: decisoes, titulo: conteudos.titulo, cliente: clientes.empresa, clienteCor: clientes.cor })
      .from(decisoes)
      .innerJoin(conteudos, eq(conteudos.id, decisoes.conteudoId))
      .innerJoin(clientes, eq(clientes.id, conteudos.clienteId))
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(decisoes.createdAt), desc(decisoes.id))
      .limit(limite),
  );
}

// ------------------------------------------------------------------ links de aprovação

export async function criarLink(ator: Ator, clienteId: string, dias = 7) {
  if (!pode(ator.papel, "link", "create")) throw new SemPermissao();
  z.uuid().parse(clienteId);
  const validade = z.number().int().min(1).max(60).parse(dias);
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [l] = await tx
      .insert(linksAprovacao)
      .values({
        organizationId: ator.organizationId,
        clienteId,
        token: randomBytes(24).toString("base64url"),
        expiraEm: new Date(Date.now() + validade * 86_400_000),
        criadoPor: ator.userId,
      })
      .returning();
    return l;
  });
}

/** Tudo para montar a mensagem ao cliente. Aproveita o link que ele já tem, se ainda valer por mais de um dia. */
export async function dadosParaEnvio(ator: Ator, conteudoId: string): Promise<DadosEnvio | null> {
  if (!pode(ator.papel, "link", "create")) throw new SemPermissao();
  if (!z.uuid().safeParse(conteudoId).success) return null;
  const achado = await comOrganizacao(ator.organizationId, async (tx) => {
    const [linha] = await tx
      .select({ titulo: conteudos.titulo, status: conteudos.status, cliente: clientes })
      .from(conteudos)
      .innerJoin(clientes, eq(clientes.id, conteudos.clienteId))
      .where(eq(conteudos.id, conteudoId))
      .limit(1);
    if (!linha) return null;
    if (linha.status !== "aguardando") throw new ErroRegra("Este conteúdo não está aguardando aprovação.");
    const total = await tx.$count(conteudos, and(eq(conteudos.clienteId, linha.cliente.id), eq(conteudos.status, "aguardando")));
    // links_aprovacao não tem RLS: o filtro por organização aqui é obrigatório
    const [link] = await tx
      .select({ token: linksAprovacao.token })
      .from(linksAprovacao)
      .where(
        and(
          eq(linksAprovacao.organizationId, ator.organizationId),
          eq(linksAprovacao.clienteId, linha.cliente.id),
          isNull(linksAprovacao.revogadoEm),
          gt(linksAprovacao.expiraEm, new Date(Date.now() + 86_400_000)),
        ),
      )
      .orderBy(desc(linksAprovacao.expiraEm))
      .limit(1);
    return { ...linha, total, token: link?.token };
  });
  if (!achado) return null;
  const [org] = await db.select({ nome: organization.name }).from(organization).where(eq(organization.id, ator.organizationId)).limit(1);
  const { cliente } = achado;
  return {
    token: achado.token ?? (await criarLink(ator, cliente.id, 15)).token,
    telefone: cliente.whatsapp,
    cliente: cliente.empresa,
    responsavel: cliente.responsavel,
    agencia: org?.nome ?? "",
    titulo: achado.titulo,
    total: achado.total,
  };
}

export async function listarLinks(ator: Ator) {
  exigir(ator, "read");
  // links_aprovacao não tem RLS: o filtro por organização aqui é obrigatório
  return comOrganizacao(ator.organizationId, (tx) =>
    tx
      .select({ l: linksAprovacao, cliente: clientes.empresa, telefone: clientes.whatsapp, responsavel: clientes.responsavel })
      .from(linksAprovacao)
      .innerJoin(clientes, eq(clientes.id, linksAprovacao.clienteId))
      .where(and(eq(linksAprovacao.organizationId, ator.organizationId), isNull(linksAprovacao.revogadoEm), gt(linksAprovacao.expiraEm, new Date())))
      .orderBy(desc(linksAprovacao.createdAt)),
  );
}

export async function revogarLink(ator: Ator, linkId: string) {
  if (!pode(ator.papel, "link", "revoke")) throw new SemPermissao();
  if (!z.uuid().safeParse(linkId).success) return false;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const r = await tx
      .update(linksAprovacao)
      .set({ revogadoEm: new Date() })
      .where(and(eq(linksAprovacao.id, linkId), eq(linksAprovacao.organizationId, ator.organizationId)))
      .returning({ id: linksAprovacao.id });
    return r.length > 0;
  });
}

// ------------------------------------------------------------------ página pública do cliente

export async function abrirLink(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [l] = await db.select().from(linksAprovacao).where(eq(linksAprovacao.token, token)).limit(1);
  if (!l || l.revogadoEm || l.expiraEm < new Date()) return null;
  return l;
}

export type PecaParaCliente = {
  id: string;
  versao: number;
  dados: Omit<ConteudoVisivel, "midias">;
  midias: MidiaVista[];
  comentarios: { autor: string; texto: string; quando: string }[];
};

export async function paginaDoCliente(token: string) {
  const link = await abrirLink(token);
  if (!link) return null;
  const [org] = await db.select({ nome: organization.name }).from(organization).where(eq(organization.id, link.organizationId)).limit(1);

  return comOrganizacao(link.organizationId, async (tx) => {
    const [cli] = await tx.select().from(clientes).where(eq(clientes.id, link.clienteId)).limit(1);
    if (!cli) return null;

    const pendentes = await tx
      .select({ id: conteudos.id, versao: conteudos.versaoEnviada })
      .from(conteudos)
      .where(and(eq(conteudos.clienteId, cli.id), eq(conteudos.status, "aguardando")))
      .orderBy(asc(conteudos.data), asc(conteudos.hora));

    const ids = pendentes.map((p) => p.id);
    const [versoes, coments] = ids.length
      ? await Promise.all([
          tx.select().from(conteudoVersoes).where(inArray(conteudoVersoes.conteudoId, ids)),
          tx
            .select()
            .from(comentarios)
            .where(and(inArray(comentarios.conteudoId, ids), eq(comentarios.interno, false)))
            .orderBy(asc(comentarios.createdAt)),
        ])
      : [[], []];

    const montadas = pendentes.map(async (p): Promise<PecaParaCliente | null> => {
      const v = versoes.find((x) => x.conteudoId === p.id && x.numero === p.versao);
      if (!v) return null;
      const { midias, ...dados } = v.dados;
      return {
        id: p.id,
        versao: v.numero,
        dados,
        midias: await paraVista(midias),
        comentarios: coments
          .filter((c) => c.conteudoId === p.id)
          .map((c) => ({ autor: c.autorNome, texto: c.texto, quando: c.createdAt.toISOString() })),
      };
    });
    const pecas = (await Promise.all(montadas)).filter((p) => p !== null);

    const recentes = await tx
      .select({ titulo: conteudos.titulo, decisao: decisoes.decisao, versao: decisoes.versao, quando: decisoes.createdAt, nome: decisoes.nome })
      .from(decisoes)
      .innerJoin(conteudos, eq(conteudos.id, decisoes.conteudoId))
      .where(and(eq(conteudos.clienteId, cli.id), eq(decisoes.origem, "link"), gte(decisoes.createdAt, new Date(Date.now() - 14 * 86_400_000))))
      .orderBy(desc(decisoes.createdAt))
      .limit(20);

    return {
      agencia: org?.nome ?? "",
      cliente: { nome: cli.empresa, responsavel: cli.responsavel, cor: cli.cor, instagram: cli.instagram },
      bio: await bioAguardando(tx, cli.id),
      expiraEm: link.expiraEm.toISOString(),
      pecas,
      recentes: recentes.map((r) => ({ ...r, quando: r.quando.toISOString() })),
    };
  });
}

export const decisaoSchema = z
  .object({
    conteudoId: z.uuid(),
    versao: z.coerce.number().int().min(1),
    decisao: z.enum(["aprovado", "alteracao", "reprovado"]),
    nome: z.string().trim().min(2, "Informe seu nome").max(80),
    comentario: z.string().trim().max(2000).default(""),
  })
  .refine((d) => d.decisao === "aprovado" || d.comentario.length > 0, {
    message: "Conte o que precisa mudar",
    path: ["comentario"],
  });

export async function decidirPeloLink(token: string, entrada: z.input<typeof decisaoSchema>) {
  const d = decisaoSchema.parse(entrada);
  const link = await abrirLink(token);
  if (!link) throw new ErroRegra("Este link expirou ou foi revogado. Peça um novo para a agência.");

  return comOrganizacao(link.organizationId, async (tx) => {
    const atual = await carregar(tx, d.conteudoId);
    // O conteúdo precisa ser do mesmo cliente do link
    if (!atual || atual.clienteId !== link.clienteId) throw new ErroRegra("Conteúdo não encontrado.");
    if (atual.status !== "aguardando") throw new ErroRegra("Este conteúdo não está mais aguardando aprovação.");
    if (atual.versaoEnviada !== d.versao)
      throw new ErroRegra("A agência atualizou este conteúdo. Recarregue a página para ver a versão nova.");

    await tx.insert(decisoes).values({
      organizationId: link.organizationId,
      conteudoId: atual.id,
      versao: d.versao,
      decisao: d.decisao,
      comentario: d.comentario,
      nome: d.nome,
      origem: "link",
      linkId: link.id,
    });
    if (d.comentario) {
      await tx.insert(comentarios).values({
        organizationId: link.organizationId,
        conteudoId: atual.id,
        versao: d.versao,
        interno: false,
        autorNome: d.nome,
        texto: d.comentario,
      });
    }
    const status: StatusConteudo = d.decisao === "aprovado" ? "aprovado" : "alteracao";
    await tx.update(conteudos).set({ status }).where(eq(conteudos.id, atual.id));
    return { status };
  });
}
