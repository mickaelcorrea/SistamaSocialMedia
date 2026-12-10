import { config } from "dotenv";

// Os testes usam um banco separado (TEST_DATABASE_URL), nunca o de desenvolvimento
config({ path: ".env.local" });
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Defina TEST_DATABASE_URL no .env.local para rodar os testes");
process.env.DATABASE_URL = url;
