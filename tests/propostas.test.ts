import { afterAll, beforeAll, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { comOrganizacao } from "@/db/tenant";
import { clientes, linksDocumento, member, organization, propostas, servicos, user } from "@/db/schema";
import { hojeSP } from "@/lib/conteudo-ui";
import { mensagemDeProposta, totais } from "@/lib/proposta";
import { somaDias } from "@/lib/utils";
import { criarCliente, obterCliente, SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import {
  atualizarProposta, criarProposta, criarServico, enviarProposta, excluirProposta, listarPropostas, listarServicos, mudarStatusProposta, obterProposta, propostaDoCliente, responderProposta, virarCliente,
} from "@/server/propostas";

let A: Ator, B: Ator;
const base = {
  empresa: "Padaria Trigo Bom", contato: "Ana Souza", whatsapp: "(48) 99999-0000", titulo: "Gestão de redes", validade: somaDias(hojeSP(), 10),
  itens: [{ nome: "12 posts", precoCentavos: 150050, qtd: 1, mensal: true }, { nome: "Fotos", precoCentavos: 65000, qtd: 2, mensal: false }],
};

async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}
beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${linksDocumento}, ${propostas}, ${servicos}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
});
afterAll(() => pool.end());

it("soma o mensal separado do que é pago uma vez", () => {
  expect(totais(base.itens)).toEqual({ mensal: 150050, unico: 130000 });
  expect(mensagemDeProposta({ contato: "Ana Souza", agencia: "Lumen", titulo: "X" }, "http://l")).toMatch(/^Olá, Ana! Aqui é da equipe Lumen/);
});

it("envia, o cliente aceita pelo link e vira cadastro", async () => {
  const p = await criarProposta(A, base);
  const { token } = (await enviarProposta(A, p.id))!;
  // Reenviar usa o mesmo link
  expect((await enviarProposta(A, p.id))!.token).toBe(token);
  await expect(atualizarProposta(A, p.id, base)).rejects.toBeInstanceOf(ErroRegra);

  const antiga = (await propostaDoCliente(token))!;
  expect(antiga.documento).toMatchObject({ agencia: "A", empresa: "Padaria Trigo Bom" });

  // Enquanto a agência edita o link não abre, e a resposta à versão antiga não vale
  await mudarStatusProposta(A, p.id, "rascunho");
  expect(await propostaDoCliente(token)).toBeNull();
  await atualizarProposta(A, p.id, { ...base, titulo: "Gestão completa" });
  await new Promise((r) => setTimeout(r, 5));
  await enviarProposta(A, p.id);
  const aceite = { decisao: "aprovada" as const, nome: "Ana", comentario: "Fechado!" };
  await expect(responderProposta(token, { ...aceite, envio: antiga.envio })).rejects.toThrow(/atualizou/);

  const atual = (await propostaDoCliente(token))!;
  await responderProposta(token, { ...aceite, envio: atual.envio });
  await expect(responderProposta(token, { ...aceite, decisao: "recusada", envio: atual.envio })).rejects.toThrow(/já foi respondida/);
  expect(await obterProposta(A, p.id)).toMatchObject({ status: "aprovada", respostaNome: "Ana", respostaComentario: "Fechado!" });

  const cid = (await virarCliente(A, p.id))!;
  expect(await obterCliente(A, cid)).toMatchObject({ empresa: "Padaria Trigo Bom", responsavel: "Ana Souza", valorMensalCentavos: 150050, servicos: ["12 posts"] });
  expect(await virarCliente(A, p.id)).toBe(cid);
});

it("vencida não pode ser enviada nem aceita", async () => {
  const p = await criarProposta(A, { ...base, validade: somaDias(hojeSP(), -1) });
  await expect(enviarProposta(A, p.id)).rejects.toThrow(/validade/);
  await atualizarProposta(A, p.id, base);
  const { token } = (await enviarProposta(A, p.id))!;
  // Pela organização: sem ela a política do banco não deixa alterar (a não ser como superusuário, como no CI)
  await comOrganizacao(A.organizationId, (tx) => tx.execute(sql`UPDATE propostas SET validade = ${somaDias(hojeSP(), -1)} WHERE id = ${p.id}`));
  const d = (await propostaDoCliente(token))!;
  expect(d.vencida).toBe(true);
  await expect(responderProposta(token, { decisao: "aprovada", nome: "Ana", envio: d.envio })).rejects.toThrow(/validade/);
  expect(await excluirProposta(A, p.id)).toBe(true);
  expect(await propostaDoCliente(token)).toBeNull();
});

it("não mistura organizações e respeita o papel", async () => {
  const p = await criarProposta(B, base);
  await criarServico(B, { nome: "Serviço da B", precoCentavos: 100, mensal: true });
  const cliB = await criarCliente(B, { empresa: "Cliente da B" });
  expect((await listarPropostas(A)).some((x) => x.id === p.id)).toBe(false);
  expect(await listarServicos(A)).toHaveLength(0);
  expect(await obterProposta(A, p.id)).toBeNull();
  expect(await enviarProposta(A, p.id)).toBeNull();
  expect(await excluirProposta(A, p.id)).toBe(false);
  await expect(criarProposta(A, { ...base, clienteId: cliB.id })).rejects.toBeInstanceOf(ErroRegra);
  await expect(listarPropostas({ ...A, papel: "designer" })).rejects.toBeInstanceOf(SemPermissao);
  await expect(excluirProposta({ ...B, papel: "atendimento" }, p.id)).rejects.toBeInstanceOf(SemPermissao);
});
