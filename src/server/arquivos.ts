import { AwsClient } from "aws4fetch";
import type { Midia } from "@/db/schema";
import type { MidiaVista } from "@/lib/midia";

/*
  Arquivos no Cloudflare R2, pela API compatível com S3 (trocar de provedor é trocar o endereço).
  O espaço é privado: o navegador envia e lê com endereços assinados, que vencem sozinhos.
*/

const HORA = 3_600_000;

function config() {
  const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
  if (!R2_ENDPOINT || !R2_BUCKET || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) return null;
  return {
    base: `${R2_ENDPOINT.replace(/\/$/, "")}/${R2_BUCKET}`,
    cliente: new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: "s3", region: "auto", retries: 2 }),
  };
}

function exigirConfig() {
  const c = config();
  if (!c) throw new Error("Armazenamento de arquivos não configurado");
  return c;
}

export const arquivosConfigurados = () => config() !== null;

/** Pasta do conteúdo. O prefixo separa os arquivos de teste dos do sistema no ar. */
export const pastaDe = (organizationId: string, conteudoId: string) =>
  `${process.env.R2_PREFIXO || "arquivos"}/${organizationId}/${conteudoId}/`;

/** Endereço para o navegador enviar direto ao R2. Vale só para este tipo e este tamanho. */
export async function urlDeEnvio(chave: string, tipo: string, tamanho: number) {
  const { base, cliente } = exigirConfig();
  const r = await cliente.sign(`${base}/${chave}?X-Amz-Expires=3600`, {
    method: "PUT",
    headers: { "content-type": tipo, "content-length": String(tamanho) },
    aws: { signQuery: true, allHeaders: true },
  });
  return r.url;
}

export async function urlDeLeitura(chave: string) {
  const { base, cliente } = exigirConfig();
  // A hora cheia deixa o endereço igual por até uma hora, para o navegador aproveitar o cache
  const datetime = new Date(Math.floor(Date.now() / HORA) * HORA).toISOString().replace(/[:-]|\.\d{3}/g, "");
  const r = await cliente.sign(`${base}/${chave}?X-Amz-Expires=${12 * 3600}`, { aws: { signQuery: true, datetime } });
  return r.url;
}

/** Endereço que baixa o arquivo com o nome original, em vez de abrir no navegador */
export async function urlDeDownload(chave: string, nome: string) {
  const { base, cliente } = exigirConfig();
  const url = new URL(`${base}/${chave}`);
  url.searchParams.set("X-Amz-Expires", "600");
  const seguro = encodeURIComponent(nome).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  url.searchParams.set("response-content-disposition", `attachment; filename*=UTF-8''${seguro}`);
  return (await cliente.sign(url.toString(), { aws: { signQuery: true } })).url;
}

export async function paraVista(midias: Midia[] | undefined): Promise<MidiaVista[]> {
  if (!midias?.length || !arquivosConfigurados()) return [];
  return Promise.all(midias.map(async (m) => ({ id: m.id, nome: m.nome, tipo: m.tipo, url: await urlDeLeitura(m.chave) })));
}

/** Tipo e tamanho reais do arquivo que chegou, ou null se ele não existe */
export async function conferirArquivo(chave: string) {
  const { base, cliente } = exigirConfig();
  const r = await cliente.fetch(`${base}/${chave}`, { method: "HEAD" });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Falha ao conferir arquivo (${r.status})`);
  return { tipo: r.headers.get("content-type") ?? "", tamanho: Number(r.headers.get("content-length") ?? 0) };
}

/** Apaga sem interromper quem chamou: um arquivo que sobra não pode travar a tela */
export async function apagarArquivos(chaves: string[]) {
  const c = config();
  if (!c) return;
  await Promise.all(
    chaves.map(async (k) => {
      try {
        const r = await c.cliente.fetch(`${c.base}/${k}`, { method: "DELETE" });
        if (!r.ok) console.error(`[arquivos] não apagou (${r.status})`);
      } catch (e) {
        console.error("[arquivos] não apagou", e);
      }
    }),
  );
}
