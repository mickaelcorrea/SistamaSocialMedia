// Regras dos arquivos da biblioteca. Servem para o servidor e o navegador.
const MB = 1024 * 1024;

export const PASTAS = ["Identidade visual", "Artes", "Fotos", "Vídeos", "Contratos", "Referências", "Outros"] as const;
export type Pasta = (typeof PASTAS)[number];

// O tipo sai da extensão: para fontes e arquivos do Adobe o navegador costuma mandar o tipo vazio
const TIPOS: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", heic: "image/heic", svg: "image/svg+xml",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
  mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav",
  pdf: "application/pdf", ai: "application/postscript", eps: "application/postscript", psd: "image/vnd.adobe.photoshop",
  ttf: "font/ttf", otf: "font/otf", woff: "font/woff", woff2: "font/woff2",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain", csv: "text/csv", zip: "application/zip",
};

export const MAX_ARQUIVO = 300 * MB;
export const MAX_POR_VEZ = 10;
export const ACEITOS = Object.keys(TIPOS).map((e) => `.${e}`).join(",");

export const extensaoDe = (nome: string) => /\.([a-z0-9]+)$/i.exec(nome.trim())?.[1].toLowerCase() ?? "";
export const tipoDe = (nome: string) => TIPOS[extensaoDe(nome)] ?? null;
/** Imagens que todo navegador mostra */
export const temMiniatura = (tipo: string) => ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"].includes(tipo);

/** Devolve a mensagem de erro, ou null se o arquivo pode ser enviado */
export function problemaNoArquivoLivre(a: { nome: string; tamanho: number }) {
  if (!tipoDe(a.nome)) return `“${a.nome}” não é aceito. Use imagem, vídeo, áudio, PDF, Office, fonte, PSD, AI ou ZIP.`;
  if (a.tamanho <= 0) return `“${a.nome}” está vazio.`;
  if (a.tamanho > MAX_ARQUIVO) return `“${a.nome}” passou do limite de ${MAX_ARQUIVO / MB} MB.`;
  return null;
}

export function pastaSugerida(nome: string): Pasta {
  const t = tipoDe(nome) ?? "";
  if (t.startsWith("video/")) return "Vídeos";
  if (t.startsWith("font/") || t === "application/postscript") return "Identidade visual";
  if (t === "image/vnd.adobe.photoshop") return "Artes";
  if (t.startsWith("image/")) return "Fotos";
  return "Outros";
}

export function tamanhoLegivel(bytes: number) {
  if (bytes >= 1024 * MB) return `${(bytes / (1024 * MB)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB`;
  if (bytes >= MB) return `${(bytes / MB).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** O que vai para a tela. `miniatura` é um endereço temporário, só para imagens. */
export type ArquivoVista = {
  id: string; nome: string; pasta: string; tipo: string; tamanho: number; quando: string;
  clienteId: string; clienteNome: string; clienteCor: string; miniatura: string | null;
};
