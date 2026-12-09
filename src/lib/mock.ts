// Dados fictícios do protótipo. Nada aqui vem de banco de dados.
// Quando o backend existir, estes tipos viram a base do schema Prisma.

export const HOJE = "2026-12-09";

export type Canal = "instagram" | "facebook" | "tiktok" | "linkedin" | "pinterest";
export type Formato = "Post" | "Carrossel" | "Reels" | "Stories" | "Vídeo" | "Artigo";
export type StatusConteudo =
  | "ideia"
  | "planejamento"
  | "producao"
  | "revisao"
  | "aguardando"
  | "alteracao"
  | "aprovado"
  | "agendado"
  | "publicado";

export const STATUS: { id: StatusConteudo; label: string; cor: string }[] = [
  { id: "ideia", label: "Ideia", cor: "zinc" },
  { id: "planejamento", label: "Planejamento", cor: "sky" },
  { id: "producao", label: "Produção", cor: "indigo" },
  { id: "revisao", label: "Revisão interna", cor: "violet" },
  { id: "aguardando", label: "Aguardando aprovação", cor: "amber" },
  { id: "alteracao", label: "Alteração solicitada", cor: "rose" },
  { id: "aprovado", label: "Aprovado", cor: "emerald" },
  { id: "agendado", label: "Agendado", cor: "teal" },
  { id: "publicado", label: "Publicado", cor: "green" },
];

export type Papel = "admin" | "editor" | "designer" | "atendimento";

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  iniciais: string;
  cor: string;
  clientes: string[] | "todos";
}

export interface Cliente {
  id: string;
  empresa: string;
  responsavel: string;
  segmento: string;
  email: string;
  whatsapp: string;
  instagram: string;
  status: "ativo" | "pausado" | "inativo";
  inicio: string;
  vencimento: number; // dia do mês
  valor: number;
  servicos: string[];
  canais: Canal[];
  cor: string;
  briefing: {
    publico: string;
    objetivos: string;
    tomDeVoz: string;
    diferenciais: string;
    concorrentes: string;
    pilares: string[];
  };
  paleta: string[];
}

export interface Conteudo {
  id: string;
  clienteId: string;
  titulo: string;
  formato: Formato;
  canal: Canal;
  data: string;
  hora: string;
  status: StatusConteudo;
  pilar: string;
  funil: "Topo" | "Meio" | "Fundo";
  legenda: string;
  hashtags: string;
  cta: string;
  responsavelId: string;
  versao: number;
  comentarios: { autor: string; texto: string; quando: string; interno: boolean }[];
  checklist: { item: string; feito: boolean }[];
}

export interface Tarefa {
  id: string;
  titulo: string;
  clienteId?: string;
  conteudoId?: string;
  responsavelId: string;
  prazo: string;
  prioridade: "baixa" | "media" | "alta";
  status: "a_fazer" | "fazendo" | "feito";
}

export interface Arquivo {
  id: string;
  nome: string;
  clienteId: string;
  tipo: "imagem" | "video" | "pdf" | "fonte" | "doc";
  pasta: string;
  tamanhoMb: number;
  data: string;
}

export interface Transacao {
  id: string;
  descricao: string;
  clienteId?: string;
  tipo: "receita" | "despesa";
  valor: number;
  vencimento: string;
  status: "pago" | "pendente" | "atrasado";
  categoria: string;
}

export interface Proposta {
  id: string;
  clienteNome: string;
  titulo: string;
  valor: number;
  validade: string;
  status: "rascunho" | "enviada" | "aprovada" | "recusada";
  enviadaEm?: string;
}

export const organizacao = {
  nome: "Studio Lumen",
  plano: "Pro",
  limites: { clientes: 25, colaboradores: 5, armazenamentoGb: 50, creditosIA: 2000 },
  uso: { clientes: 6, colaboradores: 4, armazenamentoGb: 18.4, creditosIA: 1240 },
};

export const usuarios: Usuario[] = [
  { id: "u1", nome: "Mariana Costa", email: "mariana@studiolumen.com.br", papel: "admin", iniciais: "MC", cor: "bg-brand-500", clientes: "todos" },
  { id: "u2", nome: "Lucas Andrade", email: "lucas@studiolumen.com.br", papel: "designer", iniciais: "LA", cor: "bg-sky-500", clientes: ["c1", "c2", "c4"] },
  { id: "u3", nome: "Bianca Rocha", email: "bianca@studiolumen.com.br", papel: "editor", iniciais: "BR", cor: "bg-rose-500", clientes: ["c1", "c3", "c5", "c6"] },
  { id: "u4", nome: "Thiago Melo", email: "thiago@studiolumen.com.br", papel: "atendimento", iniciais: "TM", cor: "bg-amber-500", clientes: "todos" },
];

export const usuarioAtual = usuarios[0];

export const clientes: Cliente[] = [
  {
    id: "c1",
    empresa: "Café Aurora",
    responsavel: "Renata Lima",
    segmento: "Cafeteria",
    email: "renata@cafeaurora.com.br",
    whatsapp: "(48) 99812-4410",
    instagram: "@cafeaurora",
    status: "ativo",
    inicio: "2025-03-10",
    vencimento: 10,
    valor: 1800,
    servicos: ["12 posts/mês", "8 stories/semana", "Relatório mensal"],
    canais: ["instagram", "facebook", "tiktok"],
    cor: "bg-amber-600",
    briefing: {
      publico: "Jovens adultos de 22 a 40 anos, trabalhadores remotos e estudantes da região central.",
      objetivos: "Aumentar o movimento nas tardes de semana e divulgar a linha de cafés especiais.",
      tomDeVoz: "Acolhedor, leve e bem-humorado, sem gírias excessivas.",
      diferenciais: "Grãos de produtores locais, ambiente para trabalhar, wi-fi rápido.",
      concorrentes: "Grão Nobre, Café da Praça",
      pilares: ["Produto", "Bastidores", "Comunidade", "Promoções"],
    },
    paleta: ["#3b2416", "#c8874a", "#f3e6d4", "#6b8f71"],
  },
  {
    id: "c2",
    empresa: "Clínica Sorriso Pleno",
    responsavel: "Dr. Henrique Vidal",
    segmento: "Odontologia",
    email: "contato@sorrisopleno.com.br",
    whatsapp: "(48) 99120-7788",
    instagram: "@sorrisopleno",
    status: "ativo",
    inicio: "2024-11-02",
    vencimento: 5,
    valor: 2600,
    servicos: ["16 posts/mês", "4 Reels/mês", "Gestão de tráfego"],
    canais: ["instagram", "facebook"],
    cor: "bg-sky-600",
    briefing: {
      publico: "Adultos de 28 a 55 anos, classes B e C, interessados em estética dental.",
      objetivos: "Gerar agendamentos de avaliação para lentes e clareamento.",
      tomDeVoz: "Profissional, confiável e didático.",
      diferenciais: "Atendimento humanizado, tecnologia de escaneamento digital.",
      concorrentes: "OdontoMais, Clínica Sorrir",
      pilares: ["Educação", "Antes e depois", "Equipe", "Depoimentos"],
    },
    paleta: ["#0c4a6e", "#38bdf8", "#f0f9ff", "#14b8a6"],
  },
  {
    id: "c3",
    empresa: "Fit Studio Tubarão",
    responsavel: "Camila Torres",
    segmento: "Academia",
    email: "camila@fitstudio.com.br",
    whatsapp: "(48) 99654-3021",
    instagram: "@fitstudiotb",
    status: "ativo",
    inicio: "2025-07-01",
    vencimento: 15,
    valor: 1500,
    servicos: ["10 posts/mês", "6 Reels/mês"],
    canais: ["instagram", "tiktok"],
    cor: "bg-lime-600",
    briefing: {
      publico: "Mulheres de 25 a 45 anos que buscam treino funcional em grupo.",
      objetivos: "Vender planos trimestrais e reduzir cancelamentos.",
      tomDeVoz: "Energético, motivador e próximo.",
      diferenciais: "Turmas pequenas, acompanhamento individual.",
      concorrentes: "Academia Força Total",
      pilares: ["Treino", "Resultados", "Comunidade", "Nutrição"],
    },
    paleta: ["#1a2e05", "#84cc16", "#f7fee7", "#f97316"],
  },
  {
    id: "c4",
    empresa: "Imobiliária Horizonte",
    responsavel: "Paulo Siqueira",
    segmento: "Imobiliário",
    email: "paulo@horizonteimoveis.com.br",
    whatsapp: "(48) 99901-2233",
    instagram: "@horizonteimoveis",
    status: "ativo",
    inicio: "2025-01-20",
    vencimento: 20,
    valor: 3200,
    servicos: ["20 posts/mês", "LinkedIn", "Vídeos de imóveis"],
    canais: ["instagram", "facebook", "linkedin"],
    cor: "bg-slate-700",
    briefing: {
      publico: "Famílias e investidores de 30 a 60 anos.",
      objetivos: "Gerar leads qualificados para lançamentos.",
      tomDeVoz: "Sofisticado, seguro e objetivo.",
      diferenciais: "Curadoria de imóveis e assessoria completa no financiamento.",
      concorrentes: "Lar Imóveis, Prime Casa",
      pilares: ["Imóveis", "Mercado", "Dicas", "Institucional"],
    },
    paleta: ["#0f172a", "#c9a227", "#f8fafc", "#475569"],
  },
  {
    id: "c5",
    empresa: "Bella Pet",
    responsavel: "Júlia Martins",
    segmento: "Pet shop",
    email: "julia@bellapet.com.br",
    whatsapp: "(48) 99777-1200",
    instagram: "@bellapet",
    status: "pausado",
    inicio: "2025-05-05",
    vencimento: 25,
    valor: 1200,
    servicos: ["8 posts/mês"],
    canais: ["instagram"],
    cor: "bg-pink-500",
    briefing: {
      publico: "Tutores de cães e gatos da cidade.",
      objetivos: "Divulgar banho e tosa e a linha de rações premium.",
      tomDeVoz: "Fofo, divertido e cuidadoso.",
      diferenciais: "Leva e traz gratuito.",
      concorrentes: "Mundo Animal",
      pilares: ["Pets clientes", "Cuidados", "Produtos"],
    },
    paleta: ["#831843", "#f472b6", "#fdf2f8", "#22d3ee"],
  },
  {
    id: "c6",
    empresa: "Vinícola Serra Alta",
    responsavel: "Eduarda Bassi",
    segmento: "Bebidas",
    email: "eduarda@serraalta.com.br",
    whatsapp: "(49) 99230-6655",
    instagram: "@serraaltavinhos",
    status: "ativo",
    inicio: "2026-02-14",
    vencimento: 10,
    valor: 2400,
    servicos: ["12 posts/mês", "Campanhas sazonais", "Pinterest"],
    canais: ["instagram", "facebook", "pinterest"],
    cor: "bg-red-800",
    briefing: {
      publico: "Apreciadores de vinho de 30 a 65 anos, turistas da serra catarinense.",
      objetivos: "Vender pelo e-commerce e lotar as visitas guiadas.",
      tomDeVoz: "Elegante, caloroso e contador de histórias.",
      diferenciais: "Vinhos de altitude premiados, enoturismo.",
      concorrentes: "Vinícola Monte Belo",
      pilares: ["Vinhos", "Terroir", "Harmonização", "Enoturismo"],
    },
    paleta: ["#450a0a", "#b45309", "#fef3c7", "#365314"],
  },
];

const L = (s: string) => s;

export const conteudos: Conteudo[] = [
  { id: "p1", clienteId: "c1", titulo: "Lançamento do café gelado de caramelo", formato: "Reels", canal: "instagram", data: "2026-12-10", hora: "18:00", status: "aguardando", pilar: "Produto", funil: "Topo", legenda: L("O verão chegou e trouxe companhia ☀️ Nosso novo cold brew de caramelo salgado já está no balcão. Vem provar antes que acabe!"), hashtags: "#cafeaurora #coldbrew #cafeespecial", cta: "Marque quem vai dividir um com você", responsavelId: "u2", versao: 2, comentarios: [{ autor: "Bianca Rocha", texto: "Ajustei a legenda para ficar mais curta.", quando: "08/12 14:20", interno: true }], checklist: [{ item: "Roteiro", feito: true }, { item: "Gravação", feito: true }, { item: "Edição", feito: true }, { item: "Legenda", feito: true }] },
  { id: "p2", clienteId: "c1", titulo: "Bastidores: torra da semana", formato: "Stories", canal: "instagram", data: "2026-12-11", hora: "10:00", status: "producao", pilar: "Bastidores", funil: "Meio", legenda: "Sequência de 5 stories mostrando a torra.", hashtags: "", cta: "Responda a enquete", responsavelId: "u2", versao: 1, comentarios: [], checklist: [{ item: "Captação", feito: true }, { item: "Edição", feito: false }] },
  { id: "p3", clienteId: "c2", titulo: "5 mitos sobre clareamento dental", formato: "Carrossel", canal: "instagram", data: "2026-12-09", hora: "12:00", status: "agendado", pilar: "Educação", funil: "Topo", legenda: "Clareamento enfraquece os dentes? Arraste para descobrir a verdade sobre os 5 mitos mais comuns.", hashtags: "#clareamentodental #odontologia #sorrisopleno", cta: "Agende sua avaliação pelo link da bio", responsavelId: "u3", versao: 1, comentarios: [], checklist: [{ item: "Texto", feito: true }, { item: "Arte", feito: true }, { item: "Revisão", feito: true }] },
  { id: "p4", clienteId: "c2", titulo: "Depoimento — lentes de contato dental", formato: "Reels", canal: "instagram", data: "2026-12-12", hora: "19:00", status: "alteracao", pilar: "Depoimentos", funil: "Fundo", legenda: "A Patrícia conta como foi a experiência com as lentes.", hashtags: "#lentesdecontatodental", cta: "Fale com a gente no WhatsApp", responsavelId: "u2", versao: 1, comentarios: [{ autor: "Dr. Henrique Vidal", texto: "Podem trocar a música por algo mais calmo?", quando: "08/12 17:02", interno: false }], checklist: [{ item: "Edição", feito: true }, { item: "Trilha", feito: false }] },
  { id: "p5", clienteId: "c3", titulo: "Desafio 21 dias de dezembro", formato: "Carrossel", canal: "instagram", data: "2026-12-14", hora: "07:00", status: "revisao", pilar: "Treino", funil: "Meio", legenda: "21 dias, 21 treinos curtos. Quem topa terminar o ano em movimento?", hashtags: "#fitstudio #desafio21dias", cta: "Comente EU TOPO", responsavelId: "u3", versao: 1, comentarios: [], checklist: [{ item: "Texto", feito: true }, { item: "Arte", feito: false }] },
  { id: "p6", clienteId: "c3", titulo: "Treino de 15 minutos em casa", formato: "Reels", canal: "tiktok", data: "2026-12-16", hora: "18:30", status: "planejamento", pilar: "Treino", funil: "Topo", legenda: "", hashtags: "", cta: "", responsavelId: "u3", versao: 1, comentarios: [], checklist: [] },
  { id: "p7", clienteId: "c4", titulo: "Lançamento Residencial Mirante", formato: "Vídeo", canal: "instagram", data: "2026-12-15", hora: "11:00", status: "aguardando", pilar: "Imóveis", funil: "Fundo", legenda: "Vista definitiva para o mar. Conheça o Residencial Mirante: 2 e 3 suítes, a partir de R$ 890 mil.", hashtags: "#horizonteimoveis #lancamento", cta: "Agende sua visita", responsavelId: "u2", versao: 1, comentarios: [], checklist: [{ item: "Drone", feito: true }, { item: "Edição", feito: true }] },
  { id: "p8", clienteId: "c4", titulo: "Taxa Selic e financiamento em 2027", formato: "Artigo", canal: "linkedin", data: "2026-12-17", hora: "09:00", status: "producao", pilar: "Mercado", funil: "Meio", legenda: "", hashtags: "", cta: "", responsavelId: "u3", versao: 1, comentarios: [], checklist: [] },
  { id: "p9", clienteId: "c6", titulo: "Harmonização para a ceia de Natal", formato: "Carrossel", canal: "instagram", data: "2026-12-18", hora: "17:00", status: "aprovado", pilar: "Harmonização", funil: "Meio", legenda: "Peru, bacalhau ou lombo? Para cada prato da ceia, um rótulo Serra Alta.", hashtags: "#serraalta #vinhodealtitude #natal", cta: "Garanta no e-commerce com frete grátis", responsavelId: "u3", versao: 3, comentarios: [], checklist: [{ item: "Arte", feito: true }] },
  { id: "p10", clienteId: "c6", titulo: "Visitas guiadas de verão", formato: "Post", canal: "facebook", data: "2026-12-20", hora: "10:00", status: "ideia", pilar: "Enoturismo", funil: "Topo", legenda: "", hashtags: "", cta: "", responsavelId: "u3", versao: 1, comentarios: [], checklist: [] },
  { id: "p11", clienteId: "c1", titulo: "Promoção de fim de ano", formato: "Post", canal: "instagram", data: "2026-12-22", hora: "12:00", status: "planejamento", pilar: "Promoções", funil: "Fundo", legenda: "", hashtags: "", cta: "", responsavelId: "u2", versao: 1, comentarios: [], checklist: [] },
  { id: "p12", clienteId: "c2", titulo: "Conheça a equipe", formato: "Post", canal: "facebook", data: "2026-12-03", hora: "12:00", status: "publicado", pilar: "Equipe", funil: "Topo", legenda: "", hashtags: "", cta: "", responsavelId: "u2", versao: 1, comentarios: [], checklist: [] },
  { id: "p13", clienteId: "c1", titulo: "Cliente da semana", formato: "Post", canal: "instagram", data: "2026-12-05", hora: "15:00", status: "publicado", pilar: "Comunidade", funil: "Meio", legenda: "", hashtags: "", cta: "", responsavelId: "u2", versao: 1, comentarios: [], checklist: [] },
  { id: "p14", clienteId: "c4", titulo: "Checklist para comprar o primeiro imóvel", formato: "Carrossel", canal: "instagram", data: "2026-12-07", hora: "18:00", status: "aguardando", pilar: "Dicas", funil: "Topo", legenda: "", hashtags: "", cta: "", responsavelId: "u3", versao: 1, comentarios: [], checklist: [] },
  { id: "p15", clienteId: "c6", titulo: "Rótulo do mês: Cabernet Franc", formato: "Reels", canal: "instagram", data: "2026-12-26", hora: "19:00", status: "ideia", pilar: "Vinhos", funil: "Topo", legenda: "", hashtags: "", cta: "", responsavelId: "u2", versao: 1, comentarios: [], checklist: [] },
  { id: "p16", clienteId: "c3", titulo: "Resultado da aluna Fernanda", formato: "Post", canal: "instagram", data: "2026-12-02", hora: "08:00", status: "publicado", pilar: "Resultados", funil: "Fundo", legenda: "", hashtags: "", cta: "", responsavelId: "u3", versao: 1, comentarios: [], checklist: [] },
];

export const tarefas: Tarefa[] = [
  { id: "t1", titulo: "Ajustar trilha do Reels de depoimento", clienteId: "c2", conteudoId: "p4", responsavelId: "u2", prazo: "2026-12-09", prioridade: "alta", status: "fazendo" },
  { id: "t2", titulo: "Finalizar arte do desafio 21 dias", clienteId: "c3", conteudoId: "p5", responsavelId: "u2", prazo: "2026-12-10", prioridade: "alta", status: "a_fazer" },
  { id: "t3", titulo: "Reunião de pauta de janeiro — Café Aurora", clienteId: "c1", responsavelId: "u4", prazo: "2026-12-11", prioridade: "media", status: "a_fazer" },
  { id: "t4", titulo: "Escrever artigo sobre Selic", clienteId: "c4", conteudoId: "p8", responsavelId: "u3", prazo: "2026-12-13", prioridade: "media", status: "fazendo" },
  { id: "t5", titulo: "Enviar relatório de novembro — Sorriso Pleno", clienteId: "c2", responsavelId: "u1", prazo: "2026-12-08", prioridade: "alta", status: "a_fazer" },
  { id: "t6", titulo: "Captar fotos da vinícola", clienteId: "c6", responsavelId: "u2", prazo: "2026-12-16", prioridade: "baixa", status: "a_fazer" },
  { id: "t7", titulo: "Revisar proposta da Padaria Trigo Bom", responsavelId: "u1", prazo: "2026-12-09", prioridade: "media", status: "a_fazer" },
  { id: "t8", titulo: "Publicar Stories da torra", clienteId: "c1", conteudoId: "p2", responsavelId: "u4", prazo: "2026-12-11", prioridade: "baixa", status: "feito" },
];

export const arquivos: Arquivo[] = [
  { id: "a1", nome: "logo-aurora.svg", clienteId: "c1", tipo: "imagem", pasta: "Identidade visual", tamanhoMb: 0.1, data: "2025-03-12" },
  { id: "a2", nome: "manual-de-marca.pdf", clienteId: "c1", tipo: "pdf", pasta: "Identidade visual", tamanhoMb: 4.2, data: "2025-03-12" },
  { id: "a3", nome: "coldbrew-v2.mp4", clienteId: "c1", tipo: "video", pasta: "Artes", tamanhoMb: 86, data: "2026-12-08" },
  { id: "a4", nome: "contrato-2026.pdf", clienteId: "c2", tipo: "pdf", pasta: "Contratos", tamanhoMb: 0.6, data: "2026-01-02" },
  { id: "a5", nome: "fotos-equipe.zip", clienteId: "c2", tipo: "doc", pasta: "Fotos", tamanhoMb: 240, data: "2026-11-20" },
  { id: "a6", nome: "Montserrat.ttf", clienteId: "c3", tipo: "fonte", pasta: "Identidade visual", tamanhoMb: 0.3, data: "2025-07-02" },
  { id: "a7", nome: "mirante-drone.mp4", clienteId: "c4", tipo: "video", pasta: "Vídeos", tamanhoMb: 512, data: "2026-12-04" },
  { id: "a8", nome: "planta-mirante.pdf", clienteId: "c4", tipo: "pdf", pasta: "Referências", tamanhoMb: 2.1, data: "2026-12-04" },
  { id: "a9", nome: "rotulos-2026.png", clienteId: "c6", tipo: "imagem", pasta: "Fotos", tamanhoMb: 8.4, data: "2026-11-28" },
  { id: "a10", nome: "carrossel-harmonizacao-v3.png", clienteId: "c6", tipo: "imagem", pasta: "Artes", tamanhoMb: 3.2, data: "2026-12-06" },
];

export const transacoes: Transacao[] = [
  { id: "f1", descricao: "Mensalidade dezembro", clienteId: "c2", tipo: "receita", valor: 2600, vencimento: "2026-12-05", status: "pago", categoria: "Mensalidade" },
  { id: "f2", descricao: "Mensalidade dezembro", clienteId: "c1", tipo: "receita", valor: 1800, vencimento: "2026-12-10", status: "pendente", categoria: "Mensalidade" },
  { id: "f3", descricao: "Mensalidade dezembro", clienteId: "c6", tipo: "receita", valor: 2400, vencimento: "2026-12-10", status: "pendente", categoria: "Mensalidade" },
  { id: "f4", descricao: "Mensalidade dezembro", clienteId: "c3", tipo: "receita", valor: 1500, vencimento: "2026-12-15", status: "pendente", categoria: "Mensalidade" },
  { id: "f5", descricao: "Mensalidade dezembro", clienteId: "c4", tipo: "receita", valor: 3200, vencimento: "2026-12-20", status: "pendente", categoria: "Mensalidade" },
  { id: "f6", descricao: "Mensalidade novembro", clienteId: "c5", tipo: "receita", valor: 1200, vencimento: "2026-11-25", status: "atrasado", categoria: "Mensalidade" },
  { id: "f7", descricao: "Vídeo institucional (avulso)", clienteId: "c4", tipo: "receita", valor: 1800, vencimento: "2026-12-04", status: "pago", categoria: "Avulso" },
  { id: "f8", descricao: "Adobe Creative Cloud", tipo: "despesa", valor: 290, vencimento: "2026-12-07", status: "pago", categoria: "Ferramentas" },
  { id: "f9", descricao: "Freelancer de edição", tipo: "despesa", valor: 900, vencimento: "2026-12-12", status: "pendente", categoria: "Equipe" },
  { id: "f10", descricao: "Assinatura Pauta (plano Pro)", tipo: "despesa", valor: 149, vencimento: "2026-12-01", status: "pago", categoria: "Ferramentas" },
  { id: "f11", descricao: "Impulsionamento Sorriso Pleno", clienteId: "c2", tipo: "despesa", valor: 600, vencimento: "2026-12-03", status: "pago", categoria: "Mídia" },
];

export const faturamentoMensal = [
  { mes: "Jul", valor: 10200 },
  { mes: "Ago", valor: 10900 },
  { mes: "Set", valor: 11400 },
  { mes: "Out", valor: 12100 },
  { mes: "Nov", valor: 12700 },
  { mes: "Dez", valor: 14500 },
];

export const propostas: Proposta[] = [
  { id: "pr1", clienteNome: "Padaria Trigo Bom", titulo: "Gestão de Instagram — plano essencial", valor: 1400, validade: "2026-12-20", status: "rascunho" },
  { id: "pr2", clienteNome: "Ótica Visão Clara", titulo: "Gestão completa + tráfego pago", valor: 2900, validade: "2026-12-15", status: "enviada", enviadaEm: "2026-12-01" },
  { id: "pr3", clienteNome: "Vinícola Serra Alta", titulo: "Campanha de verão", valor: 4500, validade: "2026-11-30", status: "aprovada", enviadaEm: "2026-11-18" },
  { id: "pr4", clienteNome: "Hamburgueria Brasa", titulo: "Gestão de TikTok", valor: 1600, validade: "2026-11-20", status: "recusada", enviadaEm: "2026-11-05" },
];

export const servicosCatalogo = [
  { nome: "Gestão de Instagram (12 posts)", preco: 1500 },
  { nome: "Reels adicional", preco: 180 },
  { nome: "Gestão de tráfego pago", preco: 900 },
  { nome: "Relatório mensal em PDF", preco: 0 },
  { nome: "Sessão de fotos", preco: 650 },
];

// ---------- Painel do superadministrador ----------
export const planosSaaS = [
  { id: "starter", nome: "Starter", mensal: 59, anual: 590, clientes: 5, colaboradores: 1, armazenamentoGb: 10, creditosIA: 300, ativo: true, assinantes: 142 },
  { id: "pro", nome: "Pro", mensal: 149, anual: 1490, clientes: 25, colaboradores: 5, armazenamentoGb: 50, creditosIA: 2000, ativo: true, assinantes: 88 },
  { id: "agencia", nome: "Agência", mensal: 349, anual: 3490, clientes: 100, colaboradores: 20, armazenamentoGb: 250, creditosIA: 10000, ativo: true, assinantes: 21 },
];

export const assinantes = [
  { id: "o1", nome: "Studio Lumen", dono: "Mariana Costa", plano: "Pro", status: "ativo", desde: "2026-03-02", mrr: 149, clientes: 6 },
  { id: "o2", nome: "Agência Maré", dono: "Rafael Nunes", plano: "Agência", status: "ativo", desde: "2026-01-14", mrr: 349, clientes: 41 },
  { id: "o3", nome: "Ju Social", dono: "Juliana Prado", plano: "Starter", status: "teste", desde: "2026-12-02", mrr: 0, clientes: 2 },
  { id: "o4", nome: "Conecta Digital", dono: "André Lopes", plano: "Pro", status: "inadimplente", desde: "2026-05-20", mrr: 149, clientes: 14 },
  { id: "o5", nome: "Pixel & Pauta", dono: "Larissa Dias", plano: "Starter", status: "cancelado", desde: "2026-04-11", mrr: 0, clientes: 0 },
  { id: "o6", nome: "Rede Criativa", dono: "Gustavo Reis", plano: "Agência", status: "ativo", desde: "2026-08-08", mrr: 349, clientes: 63 },
];

export const mrrHistorico = [
  { mes: "Jul", valor: 18200 },
  { mes: "Ago", valor: 20100 },
  { mes: "Set", valor: 22400 },
  { mes: "Out", valor: 24900 },
  { mes: "Nov", valor: 27300 },
  { mes: "Dez", valor: 29050 },
];

export const metricas = {
  seguidores: [4120, 4260, 4390, 4580, 4710, 4895],
  alcance: 38400,
  alcanceAnterior: 31200,
  impressoes: 61200,
  engajamento: 5.8,
  engajamentoAnterior: 4.9,
  cliquesLink: 412,
  visitasPerfil: 2830,
  melhores: ["p13", "p12", "p16"],
};

// ---------- Helpers de busca ----------
export const getCliente = (id?: string) => clientes.find((c) => c.id === id);
export const getUsuario = (id?: string) => usuarios.find((u) => u.id === id);
export const getConteudo = (id?: string) => conteudos.find((c) => c.id === id);

// Token de aprovação fictício -> conteúdos liberados para o cliente
export const linksAprovacao: Record<string, { clienteId: string; conteudoIds: string[]; expira: string }> = {
  "aurora-7f3k2": { clienteId: "c1", conteudoIds: ["p1", "p2", "p11"], expira: "2026-12-16" },
  "horizonte-9xq1": { clienteId: "c4", conteudoIds: ["p7", "p14"], expira: "2026-12-20" },
};
