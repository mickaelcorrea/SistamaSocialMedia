import { and, desc, eq, type SQL } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { arquivos, clientes } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { pode } from "@/lib/permissions";
import { MAX_POR_VEZ, PASTAS, extensaoDe, problemaNoArquivoLivre, temMiniatura, tipoDe, type ArquivoVista } from "@/lib/arquivo-ui";
import { apagarArquivos, arquivosConfigurados, conferirArquivo, pastaDe, urlDeDownload, urlDeEnvio, urlDeLeitura } from "./arquivos";
import { SemPermissao, type Ator } from "./clientes";
import { ErroRegra } from "./conteudos";

// Biblioteca de arquivos por cliente. O envio tem os mesmos dois passos das mídias dos conteúdos:
// o servidor assina o endereço, o navegador envia direto ao R2, e o servidor confere e registra.

function exigir(ator: Ator, acao: "read" | "create" | "delete") {
  if (!pode(ator.papel, "arquivo", acao)) throw new SemPermissao();
}

const pastaDoCliente = (ator: Ator, clienteId: string) => pastaDe(ator.organizationId, `biblioteca-${clienteId}`);

async function exigirCliente(ator: Ator, clienteId: string) {
  if (!z.uuid().safeParse(clienteId).success) throw new ErroRegra("Escolha o cliente");
  const [c] = await comOrganizacao(ator.organizationId, (tx) => tx.select({ id: clientes.id }).from(clientes).where(eq(clientes.id, clienteId)).limit(1));
  if (!c) throw new ErroRegra("Cliente não encontrado.");
}

export const LIMITE_LISTA = 300;

export async function listarArquivos(ator: Ator, f: { clienteId?: string; limite?: number } = {}): Promise<ArquivoVista[]> {
  exigir(ator, "read");
  const conds: SQL[] = f.clienteId ? [eq(arquivos.clienteId, f.clienteId)] : [];
  const linhas = await comOrganizacao(ator.organizationId, (tx) =>
    tx
      .select({ a: arquivos, clienteNome: clientes.empresa, clienteCor: clientes.cor })
      .from(arquivos)
      .innerJoin(clientes, eq(clientes.id, arquivos.clienteId))
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(arquivos.createdAt))
      .limit(f.limite ?? LIMITE_LISTA),
  );
  const ligado = arquivosConfigurados();
  return Promise.all(
    linhas.map(async ({ a, clienteNome, clienteCor }) => ({
      id: a.id, nome: a.nome, pasta: a.pasta, tipo: a.tipo, tamanho: a.tamanho, quando: a.createdAt.toISOString(),
      clienteId: a.clienteId, clienteNome, clienteCor,
      miniatura: ligado && temMiniatura(a.tipo) ? await urlDeLeitura(a.chave) : null,
    })),
  );
}

const pedido = z.object({ nome: z.string().trim().min(1).max(200), tamanho: z.number().int() });

/** Passo 1: devolve os endereços para o navegador enviar os arquivos */
export async function prepararArquivos(ator: Ator, clienteId: string, lista: z.input<typeof pedido>[]) {
  exigir(ator, "create");
  if (!arquivosConfigurados()) throw new ErroRegra("O envio de arquivos ainda não foi ligado neste sistema.");
  const pedidos = z.array(pedido).min(1).max(MAX_POR_VEZ).parse(lista);
  for (const p of pedidos) {
    const problema = problemaNoArquivoLivre(p);
    if (problema) throw new ErroRegra(problema);
  }
  await exigirCliente(ator, clienteId);
  return Promise.all(
    pedidos.map(async (p) => {
      const tipo = tipoDe(p.nome)!;
      const chave = `${pastaDoCliente(ator, clienteId)}${randomUUID()}.${extensaoDe(p.nome)}`;
      return { chave, tipo, url: await urlDeEnvio(chave, tipo, p.tamanho) };
    }),
  );
}

const enviado = z.object({ chave: z.string().max(300), nome: z.string().trim().min(1).max(200), pasta: z.enum(PASTAS) });

/** Passo 2: confere o que chegou e registra na biblioteca */
export async function registrarArquivos(ator: Ator, clienteId: string, lista: z.input<typeof enviado>[]) {
  exigir(ator, "create");
  const enviados = z.array(enviado).min(1).max(MAX_POR_VEZ).parse(lista);
  await exigirCliente(ator, clienteId);
  const pasta = pastaDoCliente(ator, clienteId);
  const novos: (typeof arquivos.$inferInsert)[] = [];
  for (const e of enviados) {
    // A chave vem do navegador: só vale se for da pasta deste cliente, nesta organização
    if (!e.chave.startsWith(pasta) || !/^[0-9a-f-]{36}\.[a-z0-9]{2,5}$/.test(e.chave.slice(pasta.length))) throw new ErroRegra("Arquivo inválido.");
    const real = await conferirArquivo(e.chave);
    if (!real) throw new ErroRegra(`“${e.nome}” não chegou ao servidor. Tente enviar de novo.`);
    const problema = extensaoDe(e.nome) === extensaoDe(e.chave) ? problemaNoArquivoLivre({ nome: e.nome, tamanho: real.tamanho }) : "Arquivo inválido.";
    if (problema) throw new ErroRegra(problema);
    novos.push({ organizationId: ator.organizationId, clienteId, pasta: e.pasta, nome: e.nome, chave: e.chave, tipo: real.tipo, tamanho: real.tamanho, criadoPor: ator.userId });
  }
  return comOrganizacao(ator.organizationId, (tx) => tx.insert(arquivos).values(novos).onConflictDoNothing({ target: arquivos.chave }).returning({ id: arquivos.id }));
}

export async function baixarArquivo(ator: Ator, id: string) {
  exigir(ator, "read");
  if (!z.uuid().safeParse(id).success) return null;
  const [a] = await comOrganizacao(ator.organizationId, (tx) => tx.select().from(arquivos).where(eq(arquivos.id, id)).limit(1));
  return a ? urlDeDownload(a.chave, a.nome) : null;
}

export async function excluirArquivo(ator: Ator, id: string) {
  exigir(ator, "delete");
  if (!z.uuid().safeParse(id).success) return false;
  const [a] = await comOrganizacao(ator.organizationId, (tx) => tx.delete(arquivos).where(eq(arquivos.id, id)).returning({ chave: arquivos.chave }));
  if (!a) return false;
  await apagarArquivos([a.chave]);
  return true;
}
