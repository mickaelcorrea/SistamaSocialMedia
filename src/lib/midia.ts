// Regras dos arquivos anexados. Servem para o servidor e o navegador.
const MB = 1024 * 1024;

export const TIPOS_MIDIA: Record<string, { ext: string; max: number }> = {
  "image/jpeg": { ext: "jpg", max: 20 * MB },
  "image/png": { ext: "png", max: 20 * MB },
  "image/webp": { ext: "webp", max: 20 * MB },
  "image/gif": { ext: "gif", max: 20 * MB },
  "video/mp4": { ext: "mp4", max: 300 * MB },
  "video/quicktime": { ext: "mov", max: 300 * MB },
  "video/webm": { ext: "webm", max: 300 * MB },
};
export const MAX_MIDIAS = 10;

export const ehVideo = (tipo: string) => tipo.startsWith("video/");

/** Devolve a mensagem de erro, ou null se o arquivo pode ser enviado */
export function problemaNoArquivo(a: { nome: string; tipo: string; tamanho: number }) {
  const t = TIPOS_MIDIA[a.tipo];
  if (!t) return `“${a.nome}” não é aceito. Use JPG, PNG, WebP, GIF, MP4, MOV ou WebM.`;
  if (a.tamanho <= 0) return `“${a.nome}” está vazio.`;
  if (a.tamanho > t.max) return `“${a.nome}” passou do limite de ${t.max / MB} MB.`;
  return null;
}

// O que vai para as telas: endereço temporário no lugar da chave interna do arquivo
export type MidiaVista = { id: string; nome: string; tipo: string; url: string };
