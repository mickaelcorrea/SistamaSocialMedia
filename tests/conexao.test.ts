import { afterAll, describe, expect, it } from "vitest";
import { PoolResistente } from "@/db/pool";

// Simula o que acontece na Vercel: o banco fecha a conexão enquanto a função está congelada
type Interno = { connection: { stream: { destroy(e?: Error): void } } };
const pool = new PoolResistente({ connectionString: process.env.DATABASE_URL, max: 2, idleTimeoutMillis: 60_000 });

afterAll(() => pool.end());

async function conexaoParada() {
  const c = await pool.connect();
  c.release();
  await new Promise((r) => setTimeout(r, 2_100));
  return c as unknown as Interno;
}

describe("conexão com o banco", () => {
  it("troca a conexão morta por uma nova em consulta simples", async () => {
    const c = await conexaoParada();
    const pedido = pool.query("select 7 as n");
    process.nextTick(() => process.nextTick(() => c.connection.stream.destroy()));
    expect((await pedido).rows[0].n).toBe(7);
  });

  it("troca a conexão morta por uma nova em transação", async () => {
    const parada = await conexaoParada();
    const pedido = pool.connect();
    process.nextTick(() => process.nextTick(() => parada.connection.stream.destroy()));
    const c = await pedido;
    expect(c).not.toBe(parada);
    await c.query("begin");
    expect((await c.query("select 7 as n")).rows[0].n).toBe(7);
    await c.query("commit");
    c.release();
  });

  it("tenta de novo quando a conexão cai ainda abrindo", async () => {
    const p = new PoolResistente({ connectionString: process.env.DATABASE_URL, max: 1 });
    const pedido = p.query("select 7 as n");
    const [abrindo] = (p as unknown as { _clients: Interno[] })._clients;
    abrindo.connection.stream.destroy(new Error("queda simulada"));
    expect((await pedido).rows[0].n).toBe(7);
    await p.end();
  });

  it("não fica tentando para sempre quando o banco está fora", async () => {
    const p = new PoolResistente({ host: "127.0.0.1", port: 1, max: 1 });
    await expect(p.query("select 1")).rejects.toThrow();
    await p.end();
  });
});
