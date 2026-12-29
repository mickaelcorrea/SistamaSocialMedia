import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/*
  Cofre das senhas dos clientes: AES-256-GCM.
  A chave vem de CREDENCIAIS_KEY (qualquer texto longo; usamos o SHA-256 dele como chave).
  Formato gravado: v1.<iv>.<tag>.<cifrado>, tudo em base64url. Sem a chave o banco sozinho não revela nada.
*/

export class CofreSemChave extends Error {
  constructor() {
    super("Defina CREDENCIAIS_KEY para guardar senhas dos clientes.");
  }
}

function chave() {
  const k = process.env.CREDENCIAIS_KEY;
  if (!k || k.length < 16) throw new CofreSemChave();
  return createHash("sha256").update(k).digest();
}

export const cofreConfigurado = () => (process.env.CREDENCIAIS_KEY ?? "").length >= 16;

export function cifrar(texto: string) {
  if (!texto) return "";
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave(), iv);
  const dados = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), dados.toString("base64url")].join(".");
}

export function decifrar(guardado: string) {
  if (!guardado) return "";
  const [v, iv, tag, dados] = guardado.split(".");
  if (v !== "v1" || !iv || !tag || dados === undefined) throw new Error("Senha guardada em formato desconhecido");
  const d = createDecipheriv("aes-256-gcm", chave(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(dados, "base64url")), d.final()]).toString("utf8");
}
