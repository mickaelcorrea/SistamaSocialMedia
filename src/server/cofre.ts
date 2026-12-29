import "server-only";
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";

/*
  Cofre das senhas dos clientes: AES-256-GCM.
  Chave: CREDENCIAIS_KEY, se existir. Sem ela, uma chave própria derivada do BETTER_AUTH_SECRET
  (que toda publicação já tem), para funcionar sem configurar nada.
  Cada senha guarda qual chave usou, então criar CREDENCIAIS_KEY depois não quebra as antigas:
    v1.<iv>.<tag>.<dados>  → CREDENCIAIS_KEY
    va.<iv>.<tag>.<dados>  → derivada do BETTER_AUTH_SECRET
*/

export class CofreSemChave extends Error {
  constructor() {
    super("Defina CREDENCIAIS_KEY (ou BETTER_AUTH_SECRET) para guardar senhas dos clientes.");
  }
}

const propria = () => {
  const k = process.env.CREDENCIAIS_KEY ?? "";
  return k.length >= 16 ? createHash("sha256").update(k).digest() : null;
};
const derivada = () => {
  const s = process.env.BETTER_AUTH_SECRET ?? "";
  return s.length >= 16 ? Buffer.from(hkdfSync("sha256", s, "pauta", "senhas-dos-clientes", 32)) : null;
};

function chave(versao: string) {
  const k = versao === "v1" ? propria() : versao === "va" ? derivada() : null;
  if (!k) throw new CofreSemChave();
  return k;
}

export const cofreConfigurado = () => Boolean(propria() ?? derivada());

export function cifrar(texto: string) {
  if (!texto) return "";
  const versao = propria() ? "v1" : "va";
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave(versao), iv);
  const dados = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return [versao, iv.toString("base64url"), c.getAuthTag().toString("base64url"), dados.toString("base64url")].join(".");
}

export function decifrar(guardado: string) {
  if (!guardado) return "";
  const [v, iv, tag, dados] = guardado.split(".");
  if (!iv || !tag || dados === undefined) throw new Error("Senha guardada em formato desconhecido");
  const d = createDecipheriv("aes-256-gcm", chave(v), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(dados, "base64url")), d.final()]).toString("utf8");
}
