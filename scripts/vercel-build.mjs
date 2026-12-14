// Build na Vercel: ao publicar, atualiza as tabelas do banco antes de compilar.
// Nas prévias (preview) o banco não é tocado.
import { execSync } from "node:child_process";

const rodar = (cmd) => execSync(cmd, { stdio: "inherit" });

if (process.env.VERCEL_ENV === "production") rodar("npx drizzle-kit migrate");
rodar("npx next build");
