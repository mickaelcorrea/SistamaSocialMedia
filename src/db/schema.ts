import { sql } from "drizzle-orm";
import { boolean, index, uniqueIndex, integer, jsonb, pgTable, text, timestamp, uuid, date } from "drizzle-orm/pg-core";
import { STATUS_CONTRATO } from "../lib/contrato";
import { STATUS_PROPOSTA, type ItemProposta } from "../lib/proposta";
import { CICLOS, IDS_PLANO } from "../lib/planos";
import { organization, user } from "./auth-schema";

// Tabelas de login, organizações, membros e convites (formato do Better Auth)
export * from "./auth-schema";

/*
  Regra de ouro do multi-tenant: toda tabela de negócio tem organization_id
  e Row Level Security ligada (ver drizzle/0001_rls.sql). O banco só devolve
  linhas da organização definida na transação por app.org_id.
*/

export type Briefing = {
  publico: string;
  objetivos: string;
  tomDeVoz: string;
  diferenciais: string;
  concorrentes: string;
  pilares: string[];
  // Perguntas que vieram depois: clientes antigos podem não ter
  beneficios?: string;
  cuidados?: string;
  evitar?: string;
};

export const clientes = pgTable(
  "clientes",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid()
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    empresa: text().notNull(),
    responsavel: text().notNull().default(""),
    segmento: text().notNull().default(""),
    email: text().notNull().default(""),
    whatsapp: text().notNull().default(""),
    instagram: text().notNull().default(""),
    status: text({ enum: ["ativo", "pausado", "inativo"] }).notNull().default("ativo"),
    inicio: date({ mode: "string" }),
    vencimentoDia: integer(),
    // Valores em centavos para não ter erro de arredondamento
    valorMensalCentavos: integer().notNull().default(0),
    // Cliente que paga com serviços (permuta) em vez de dinheiro
    permuta: boolean().notNull().default(false),
    permutaDescricao: text().notNull().default(""),
    servicos: text().array().notNull().default(sql`'{}'::text[]`),
    canais: text().array().notNull().default(sql`'{}'::text[]`),
    cor: text().notNull().default("bg-vinho"),
    paleta: text().array().notNull().default(sql`'{}'::text[]`),
    briefing: jsonb().$type<Briefing>().notNull().default({
      publico: "",
      objetivos: "",
      tomDeVoz: "",
      diferenciais: "",
      concorrentes: "",
      pilares: [],
    }),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index("clientes_org_idx").on(t.organizationId, t.empresa)],
);

export type Cliente = typeof clientes.$inferSelect;
export type NovoCliente = typeof clientes.$inferInsert;

// ---------------------------------------------------------------------------
// Conteúdos, versões, comentários e aprovações (Etapa 2)
// ---------------------------------------------------------------------------

export const STATUS_CONTEUDO = [
  "ideia", "planejamento", "producao", "revisao", "aguardando", "alteracao", "aprovado", "agendado", "publicado",
] as const;
export type StatusConteudo = (typeof STATUS_CONTEUDO)[number];

export const FORMATOS = ["Post", "Carrossel", "Reels", "Stories", "Vídeo", "Artigo"] as const;
export const CANAIS = ["instagram", "facebook", "tiktok", "linkedin", "pinterest", "youtube"] as const;

export type ItemChecklist = { item: string; feito: boolean };

// Arquivo no R2. A chave é interna; as telas recebem um endereço temporário.
export type Midia = { id: string; chave: string; nome: string; tipo: string; tamanho: number };

// O que o cliente vê e aprova. Cada versão guarda uma cópia destes campos.
export type ConteudoVisivel = {
  titulo: string;
  formato: string;
  canal: string;
  data: string | null;
  hora: string | null;
  legenda: string;
  hashtags: string;
  cta: string;
  midias?: Midia[]; // ausente nas versões antigas, de antes dos anexos
};

export const conteudos = pgTable(
  "conteudos",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    clienteId: uuid().notNull().references(() => clientes.id, { onDelete: "cascade" }),
    titulo: text().notNull(),
    formato: text().notNull().default("Post"),
    canal: text().notNull().default("instagram"),
    data: date({ mode: "string" }),
    hora: text(),
    status: text({ enum: STATUS_CONTEUDO }).notNull().default("ideia"),
    pilar: text().notNull().default(""),
    funil: text({ enum: ["Topo", "Meio", "Fundo"] }).notNull().default("Topo"),
    legenda: text().notNull().default(""),
    hashtags: text().notNull().default(""),
    cta: text().notNull().default(""),
    responsavelId: uuid().references(() => user.id, { onDelete: "set null" }),
    // Número da versão atual. Sobe quando algo visível muda depois de ir para o cliente.
    versao: integer().notNull().default(1),
    // Última versão que o cliente viu (null = ainda não foi para aprovação)
    versaoEnviada: integer(),
    checklist: jsonb().$type<ItemChecklist[]>().notNull().default([]),
    midias: jsonb().$type<Midia[]>().notNull().default([]),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [
    index("conteudos_org_data_idx").on(t.organizationId, t.data),
    index("conteudos_org_status_idx").on(t.organizationId, t.status),
    index("conteudos_cliente_idx").on(t.clienteId),
  ],
);

export const conteudoVersoes = pgTable(
  "conteudo_versoes",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    conteudoId: uuid().notNull().references(() => conteudos.id, { onDelete: "cascade" }),
    numero: integer().notNull(),
    dados: jsonb().$type<ConteudoVisivel>().notNull(),
    autorId: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("versoes_conteudo_idx").on(t.conteudoId, t.numero)],
);

export const comentarios = pgTable(
  "comentarios",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    conteudoId: uuid().notNull().references(() => conteudos.id, { onDelete: "cascade" }),
    versao: integer().notNull(),
    // Internos não aparecem para o cliente
    interno: boolean().notNull().default(true),
    autorId: uuid().references(() => user.id, { onDelete: "set null" }),
    autorNome: text().notNull(),
    texto: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("comentarios_conteudo_idx").on(t.conteudoId, t.createdAt)],
);

export const decisoes = pgTable(
  "decisoes",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    conteudoId: uuid().notNull().references(() => conteudos.id, { onDelete: "cascade" }),
    versao: integer().notNull(),
    decisao: text({ enum: ["aprovado", "alteracao", "reprovado"] }).notNull(),
    comentario: text().notNull().default(""),
    nome: text().notNull(),
    origem: text({ enum: ["link", "equipe"] }).notNull(),
    linkId: uuid(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("decisoes_org_idx").on(t.organizationId, t.createdAt)],
);

/*
  Links de aprovação. O token é a chave de acesso do cliente (sem login), por isso
  esta tabela NÃO tem RLS: a página pública precisa descobrir a organização a partir
  do token. Todo o resto continua protegido, e as telas internas filtram por organização.
*/
export const linksAprovacao = pgTable(
  "links_aprovacao",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    clienteId: uuid().notNull().references(() => clientes.id, { onDelete: "cascade" }),
    token: text().notNull().unique(),
    expiraEm: timestamp({ withTimezone: true }).notNull(),
    revogadoEm: timestamp({ withTimezone: true }),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("links_org_idx").on(t.organizationId, t.clienteId)],
);

// ---------------------------------------------------------------------------
// Tarefas da equipe e biblioteca de arquivos
// ---------------------------------------------------------------------------

export const STATUS_TAREFA = ["a_fazer", "fazendo", "feito"] as const;
export const PRIORIDADES = ["alta", "media", "baixa"] as const;
export type StatusTarefa = (typeof STATUS_TAREFA)[number];
export type Prioridade = (typeof PRIORIDADES)[number];

export const tarefas = pgTable(
  "tarefas",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    // Vazio = tarefa interna da agência
    clienteId: uuid().references(() => clientes.id, { onDelete: "cascade" }),
    titulo: text().notNull(),
    detalhes: text().notNull().default(""),
    responsavelId: uuid().references(() => user.id, { onDelete: "set null" }),
    prazo: date({ mode: "string" }),
    prioridade: text({ enum: PRIORIDADES }).notNull().default("media"),
    status: text({ enum: STATUS_TAREFA }).notNull().default("a_fazer"),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [index("tarefas_org_idx").on(t.organizationId, t.status, t.prazo), index("tarefas_cliente_idx").on(t.clienteId)],
);

export const arquivos = pgTable(
  "arquivos",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    clienteId: uuid().notNull().references(() => clientes.id, { onDelete: "cascade" }),
    pasta: text().notNull(),
    nome: text().notNull(),
    // Endereço interno no R2; as telas recebem endereços temporários
    chave: text().notNull().unique(),
    tipo: text().notNull(),
    tamanho: integer().notNull(),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("arquivos_org_idx").on(t.organizationId, t.createdAt), index("arquivos_cliente_idx").on(t.clienteId)],
);

// ---------------------------------------------------------------------------
// Financeiro da agência
// ---------------------------------------------------------------------------

export const lancamentos = pgTable(
  "lancamentos",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    // Excluir o cliente não apaga o histórico do dinheiro
    clienteId: uuid().references(() => clientes.id, { onDelete: "set null" }),
    tipo: text({ enum: ["receita", "despesa"] }).notNull(),
    descricao: text().notNull(),
    categoria: text().notNull(),
    valorCentavos: integer().notNull(),
    vencimento: date({ mode: "string" }).notNull(),
    // Vazio = ainda não foi pago
    pagoEm: date({ mode: "string" }),
    // "2026-12" quando nasceu da mensalidade do cliente
    mensalidadeMes: text(),
    // Permuta: pago com serviço, não com dinheiro. O valor é o equivalente combinado e fica fora dos totais em dinheiro
    permuta: boolean().notNull().default(false),
    permutaDescricao: text().notNull().default(""),
    // Igual em todos os lançamentos criados juntos com "repetir"
    serie: uuid(),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [
    index("lancamentos_org_idx").on(t.organizationId, t.vencimento),
    uniqueIndex("lancamentos_mensalidade_idx").on(t.clienteId, t.mensalidadeMes),
  ],
);

// ---------------------------------------------------------------------------
// Propostas comerciais
// ---------------------------------------------------------------------------

// Catálogo de serviços da agência: atalhos para montar a proposta
export const servicos = pgTable(
  "servicos",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    nome: text().notNull(),
    precoCentavos: integer().notNull().default(0),
    mensal: boolean().notNull().default(true),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("servicos_org_idx").on(t.organizationId)],
);

export const propostas = pgTable(
  "propostas",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    // Vazio enquanto a empresa ainda não é cliente
    clienteId: uuid().references(() => clientes.id, { onDelete: "set null" }),
    empresa: text().notNull(),
    contato: text().notNull().default(""),
    whatsapp: text().notNull().default(""),
    titulo: text().notNull(),
    descricao: text().notNull().default(""),
    condicoes: text().notNull().default(""),
    itens: jsonb().$type<ItemProposta[]>().notNull(),
    validade: date({ mode: "string" }).notNull(),
    status: text({ enum: STATUS_PROPOSTA }).notNull().default("rascunho"),
    enviadaEm: timestamp({ withTimezone: true }),
    respondidaEm: timestamp({ withTimezone: true }),
    // Vazio quando a resposta foi registrada pela equipe
    respostaNome: text().notNull().default(""),
    respostaComentario: text().notNull().default(""),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [index("propostas_org_idx").on(t.organizationId, t.createdAt), index("propostas_cliente_idx").on(t.clienteId)],
);

/*
  Links públicos de documentos (um por documento). Como em links_aprovacao, não tem RLS:
  a página pública descobre a organização pelo token. O documento em si continua protegido.
*/
export const linksDocumento = pgTable("links_documento", {
  token: text().primaryKey(),
  organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
  tipo: text({ enum: ["proposta", "contrato", "relatorio"] }).notNull(),
  alvoId: uuid().notNull().unique(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const contratos = pgTable(
  "contratos",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    clienteId: uuid().notNull().references(() => clientes.id, { onDelete: "cascade" }),
    titulo: text().notNull(),
    texto: text().notNull(),
    valorCentavos: integer().notNull().default(0),
    inicio: date({ mode: "string" }).notNull(),
    // Vazio = prazo indeterminado
    fim: date({ mode: "string" }),
    status: text({ enum: STATUS_CONTRATO }).notNull().default("rascunho"),
    enviadoEm: timestamp({ withTimezone: true }),
    assinadoEm: timestamp({ withTimezone: true }),
    // Vazios quando a assinatura aconteceu fora do sistema
    assinanteNome: text().notNull().default(""),
    assinanteDocumento: text().notNull().default(""),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [index("contratos_org_idx").on(t.organizationId, t.status, t.fim), index("contratos_cliente_idx").on(t.clienteId)],
);

// Resultados do mês de cada cliente, digitados pela equipe (um registro por cliente e mês)
export const metricas = pgTable(
  "metricas",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    clienteId: uuid().notNull().references(() => clientes.id, { onDelete: "cascade" }),
    // "2026-11"
    mes: text().notNull(),
    // Vazio = não informado, não aparece no relatório
    seguidores: integer(),
    alcance: integer(),
    interacoes: integer(),
    visitasPerfil: integer(),
    cliquesLink: integer(),
    // Contas que viram os conteúdos (Instagram: "visualizadores")
    visualizadores: integer(),
    visualizacoesSeguidores: integer(),
    visualizacoesNaoSeguidores: integer(),
    analise: text().notNull().default(""),
    criadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [uniqueIndex("metricas_cliente_mes_idx").on(t.clienteId, t.mes), index("metricas_org_idx").on(t.organizationId)],
);

// ---------------------------------------------------------------------------
// Assinatura do Pauta, controlada à mão pelo dono do sistema (painel /admin)
// ---------------------------------------------------------------------------

/*
  Estas tabelas são do dono do sistema, não da agência: o papel pauta_app não tem acesso
  (ver drizzle/0018_rls_assinaturas.sql). Sem linha em assinaturas = agência em teste.
*/
export const assinaturas = pgTable("assinaturas", {
  organizationId: uuid().primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  plano: text({ enum: IDS_PLANO }).notNull(),
  ciclo: text({ enum: CICLOS }).notNull(),
  // Valor combinado por ciclo. Zero = cortesia
  valorCentavos: integer().notNull(),
  // Último dia já pago. Vazio = ainda não pagou
  pagoAte: date({ mode: "string" }),
  cancelada: boolean().notNull().default(false),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
});

export const pagamentosAssinatura = pgTable(
  "pagamentos_assinatura",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => assinaturas.organizationId, { onDelete: "cascade" }),
    valorCentavos: integer().notNull(),
    pagoEm: date({ mode: "string" }).notNull(),
    // Para poder desfazer: até quando estava pago antes e até quando ficou
    ateAnterior: date({ mode: "string" }),
    ate: date({ mode: "string" }).notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("pagamentos_assinatura_org_idx").on(t.organizationId, t.createdAt)],
);

/*
  Acessos das redes sociais do cliente (usuário e senha).
  A senha nunca é gravada em texto: fica criptografada com AES-256-GCM (src/server/cofre.ts)
  e só é aberta quando alguém com permissão clica em "Mostrar" ou "Copiar".
*/
export const acessosCliente = pgTable(
  "acessos_cliente",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    clienteId: uuid().notNull().references(() => clientes.id, { onDelete: "cascade" }),
    rede: text().notNull().default("instagram"),
    usuario: text().notNull(),
    senhaCifrada: text().notNull().default(""),
    observacao: text().notNull().default(""),
    atualizadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    // Último a ver a senha, para saber quem teve acesso
    vistoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    vistoEm: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [index("acessos_cliente_idx").on(t.organizationId, t.clienteId)],
);

/*
  Bio do Instagram proposta pela agência. Uma por cliente; cada envio depois de mudar o texto
  vira uma versão nova. O cliente aprova pelo mesmo link de aprovação dos conteúdos.
*/
export const STATUS_BIO = ["rascunho", "aguardando", "aprovado", "alteracao"] as const;
export const biosInstagram = pgTable(
  "bios_instagram",
  {
    id: uuid().default(sql`gen_random_uuid()`).primaryKey(),
    organizationId: uuid().notNull().references(() => organization.id, { onDelete: "cascade" }),
    clienteId: uuid().notNull().references(() => clientes.id, { onDelete: "cascade" }),
    nome: text().notNull().default(""),
    categoria: text().notNull().default(""),
    texto: text().notNull().default(""),
    link: text().notNull().default(""),
    status: text({ enum: STATUS_BIO }).notNull().default("rascunho"),
    versao: integer().notNull().default(1),
    // Última resposta do cliente
    decisaoNome: text(),
    decisaoComentario: text(),
    decisaoVersao: integer(),
    decididoEm: timestamp({ withTimezone: true }),
    enviadoEm: timestamp({ withTimezone: true }),
    atualizadoPor: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [uniqueIndex("bios_instagram_cliente_idx").on(t.clienteId), index("bios_instagram_org_idx").on(t.organizationId)],
);

export type Conteudo = typeof conteudos.$inferSelect;
export type Decisao = typeof decisoes.$inferSelect;
