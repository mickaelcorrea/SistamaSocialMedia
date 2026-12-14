import { Pool, type PoolClient, type PoolConfig } from "pg";

// Na Vercel a função é congelada entre um acesso e outro. Enquanto isso o banco fecha as conexões
// que estavam abertas, e o próximo acesso recebia uma conexão morta ("Connection terminated
// unexpectedly"): a tela dava erro e o que a pessoa tinha preenchido não era salvo.
// Aqui a conexão é conferida antes de ser entregue, e trocada por uma nova se não responder.
// Repetir neste ponto é seguro: nenhum comando do sistema foi enviado ainda.

const PARADA_MS = 2_000; // parada há mais que isso, confere antes de usar
const RESPOSTA_MS = 2_000;
const TENTATIVAS = 4;

type Retorno = (err: Error | undefined, client: PoolClient | undefined, done: (release?: Error | boolean) => void) => void;

export class PoolResistente extends Pool {
  private ultimoUso = new WeakMap<object, number>();

  constructor(config: PoolConfig) {
    super(config);
    // Sem estes ouvintes, uma conexão que cai derrubaria o processo inteiro
    this.on("error", (e) => console.warn("Conexão ociosa com o banco encerrada:", e.message));
    this.on("connect", (c) => c.on("error", () => {}));
    this.on("release", (_e, c) => this.ultimoUso.set(c, Date.now()));
  }

  // O pool.query do pg também passa por aqui, usando a forma com callback
  override connect(): Promise<PoolClient>;
  override connect(callback: Retorno): void;
  override connect(callback?: Retorno): Promise<PoolClient> | void {
    const pedido = this.obter();
    if (!callback) return pedido;
    pedido.then(
      (c) => callback(undefined, c, c.release.bind(c)),
      (e) => callback(e, undefined, () => {}),
    );
  }

  private async obter(): Promise<PoolClient> {
    let falhas = 0;
    for (;;) {
      let cliente: PoolClient;
      try {
        cliente = await super.connect();
      } catch (e) {
        if (this.ending || ++falhas >= TENTATIVAS) throw e;
        await new Promise((r) => setTimeout(r, 100 * falhas));
        continue;
      }
      // Cada conexão morta sai do pool, então este laço termina numa viva ou numa nova
      if (await this.responde(cliente)) return cliente;
      cliente.release(true);
    }
  }

  private async responde(cliente: PoolClient) {
    const usadaEm = this.ultimoUso.get(cliente);
    if (usadaEm === undefined || Date.now() - usadaEm < PARADA_MS) return true;
    let relogio: NodeJS.Timeout | undefined;
    const limite = new Promise<false>((r) => {
      relogio = setTimeout(() => r(false), RESPOSTA_MS);
    });
    const teste = cliente.query("select 1").then(() => true, () => false);
    const ok = await Promise.race([teste, limite]);
    clearTimeout(relogio);
    return ok;
  }
}
