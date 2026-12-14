// Liga o armazenamento de imagens e vídeos (Cloudflare R2).
// Cria o espaço, libera o envio pelo navegador, testa e guarda as chaves
// nos arquivos .env deste computador e na Vercel. Nenhuma chave é mostrada na tela.
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { AwsClient } from "aws4fetch";

const BUCKET = "pauta-arquivos";
const ENDERECOS = ["https://pauta-social-gules.vercel.app", "http://localhost:3000"];

const rl = createInterface({ input: process.stdin });
const linhas = rl[Symbol.asyncIterator]();
const limpar = (v) => v.replace(/\x1b\[20[01]~/g, "").replace(/[\s"'​-‍﻿]/g, "");

// Repete a pergunta até o valor ter a forma certa, sem mostrar o que foi colado
async function perguntar(texto, entender, dica) {
  for (;;) {
    process.stdout.write(texto);
    let valor = "";
    while (!valor) {
      const { value, done } = await linhas.next();
      if (done) process.exit(1);
      valor = limpar(value);
    }
    const certo = entender(valor);
    if (certo) return certo;
    console.log(`   Esse valor nao parece certo (veio com ${valor.length} caracteres). ${dica}\n`);
  }
}

const sha256 = (v) => createHash("sha256").update(v).digest("hex");
// Na Cloudflare a chave secreta é o SHA-256 do "Token value", então os dois servem
function entenderSegredo(v) {
  if (/^[0-9a-f]{64}$/i.test(v)) return v.toLowerCase();
  if (/^(cf[a-z]{1,4}_)?[A-Za-z0-9_-]{40,}$/.test(v)) return sha256(v);
  return null;
}

console.log("Cole cada valor da tela da Cloudflare e aperte Enter.\n");
const host = await perguntar(
  "1) Endpoint (https://....r2.cloudflarestorage.com): ",
  (v) => v.match(/[0-9a-f]{32}(\.(eu|us|fedramp))?\.r2\.cloudflarestorage\.com/i)?.[0],
  "E o endereco Default, que termina em r2.cloudflarestorage.com.",
);
const id = await perguntar(
  "2) Access Key ID (32 caracteres): ",
  (v) => (/^[0-9a-f]{32}$/i.test(v) ? v.toLowerCase() : null),
  "Copie o campo Access Key ID.",
);
const segredo = await perguntar("3) Secret Access Key (64 caracteres): ", entenderSegredo, "Copie o campo Secret Access Key.");
rl.close();
console.clear();

const parar = (msg) => {
  console.error(`\nNAO DEU CERTO: ${msg}\nNada foi alterado no sistema.`);
  process.exit(1);
};

const base = `https://${host}`;
const s3 = new AwsClient({ accessKeyId: id, secretAccessKey: segredo, service: "s3", region: "auto", retries: 2 });

async function chamar(passo, caminho, init, aceitos = []) {
  let r;
  try {
    r = await s3.fetch(`${base}/${caminho}`, init);
  } catch (e) {
    parar(`${passo}: sem conexao (${e.message}).`);
  }
  if (r.ok || aceitos.includes(r.status)) return r;
  const codigo = (await r.text()).match(/<Code>(.*?)<\/Code>/)?.[1] ?? r.status;
  const ajuda =
    codigo === "SignatureDoesNotMatch"
      ? "A chave secreta nao combina com o Access Key ID. Copie as duas da mesma tela. Se a tela ja fechou, crie um token novo."
      : 'Confira se o R2 esta ativado e se a chave e "Admin Read & Write".';
  parar(`${passo}: a Cloudflare respondeu "${codigo}". ${ajuda}`);
}

console.log("Criando o espaco de arquivos...");
await chamar("criar o espaco", BUCKET, { method: "PUT" }, [409]);

const cors = `<CORSConfiguration><CORSRule>${ENDERECOS.map((o) => `<AllowedOrigin>${o}</AllowedOrigin>`).join("")}<AllowedMethod>PUT</AllowedMethod><AllowedMethod>GET</AllowedMethod><AllowedHeader>content-type</AllowedHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule></CORSConfiguration>`;
await chamar("liberar o envio", `${BUCKET}?cors`, {
  method: "PUT",
  body: cors,
  headers: { "content-type": "application/xml", "content-md5": createHash("md5").update(cors).digest("base64") },
});

console.log("Testando...");
const teste = `${BUCKET}/teste-de-configuracao/${randomUUID()}.txt`;
await chamar("gravar um arquivo", teste, { method: "PUT", body: "ok" });
const lido = await (await chamar("ler o arquivo", teste)).text();
await chamar("apagar o arquivo", teste, { method: "DELETE" });
if (lido !== "ok") parar("o arquivo de teste voltou diferente.");

const valores = { R2_ENDPOINT: base, R2_BUCKET: BUCKET, R2_ACCESS_KEY_ID: id, R2_SECRET_ACCESS_KEY: segredo };

function guardar(arquivo, novos) {
  const antigas = existsSync(arquivo) ? readFileSync(arquivo, "utf8").split(/\r?\n/) : [];
  const resto = antigas.filter((l) => !/^R2_|^# Arquivos no Cloudflare R2/.test(l)).join("\n").trimEnd();
  writeFileSync(arquivo, `${resto}\n# Arquivos no Cloudflare R2\n${Object.entries(novos).map(([k, v]) => `${k}=${v}`).join("\n")}\n`);
}
guardar(".env.local", { ...valores, R2_PREFIXO: "teste" });
guardar(".env.producao.local", valores);

console.log("Guardando na Vercel...");
let falhou = false;
for (const [nome, valor] of Object.entries(valores)) {
  const r = spawnSync(`vercel env add ${nome} production --force`, { input: valor, shell: true, encoding: "utf8" });
  if (r.status !== 0) falhou = true;
}
console.log(
  falhou
    ? "\nAs chaves funcionam e ficaram guardadas neste computador, mas a Vercel nao aceitou. Avise o Claude."
    : "\nPRONTO! Armazenamento ligado. Avise o Claude para publicar.",
);
