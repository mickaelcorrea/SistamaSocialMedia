import { afterAll, beforeAll, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { clientes, contratos, linksDocumento, member, organization, user } from "@/db/schema";
import { hojeSP } from "@/lib/conteudo-ui";
import { diasParaAvisar, documentoValido, modeloDeContrato, PREENCHER, textoDoPrazo } from "@/lib/contrato";
import { somaDias } from "@/lib/utils";
import { criarCliente, SemPermissao, type Ator } from "@/server/clientes";
import { ErroRegra } from "@/server/conteudos";
import {
  aceitarContrato, atualizarContrato, contratoDoCliente, contratosVencendo, criarContrato, enviarContrato, excluirContrato, listarContratos, mudarStatusContrato, obterContrato,
} from "@/server/contratos";
import { propostaDoCliente } from "@/server/propostas";

let A: Ator, B: Ator, cliA: string, cliB: string;
const CPF = "529.982.247-25"; // número de exemplo, só com dígitos válidos
const base = () => ({ clienteId: cliA, titulo: "Serviços", texto: "Texto completo do contrato entre as partes.", valorCentavos: 180000, inicio: hojeSP(), fim: somaDias(hojeSP(), 20) });

async function agencia(nome: string): Promise<Ator> {
  const [o] = await db.insert(organization).values({ name: nome, slug: `${nome}-${crypto.randomUUID()}`, createdAt: new Date() }).returning();
  const [u] = await db.insert(user).values({ name: `Dono ${nome}`, email: `${crypto.randomUUID()}@teste.dev` }).returning();
  return { organizationId: o.id, userId: u.id, papel: "owner" };
}
beforeAll(async () => {
  await db.execute(sql`TRUNCATE ${linksDocumento}, ${contratos}, ${clientes}, ${member}, ${organization}, ${user} CASCADE`);
  A = await agencia("A");
  B = await agencia("B");
  cliA = (await criarCliente(A, { empresa: "Café A", responsavel: "Ana Souza", whatsapp: "48999990000" })).id;
  cliB = (await criarCliente(B, { empresa: "Clínica B" })).id;
});
afterAll(() => pool.end());

it("documento, prazo e modelo", () => {
  expect(documentoValido("52998224725")).toBe(CPF);
  expect(documentoValido("11.222.333/0001-81")).toBe("11.222.333/0001-81");
  for (const ruim of ["529.982.247-24", "111.111.111-11", "11.222.333/0001-80", "123", ""]) expect(documentoValido(ruim)).toBeNull();
  expect(diasParaAvisar({ status: "assinado", fim: "2026-12-24" }, "2026-12-14")).toBe(10);
  expect(diasParaAvisar({ status: "assinado", fim: "2027-12-24" }, "2026-12-14")).toBeNull();
  expect(diasParaAvisar({ status: "encerrado", fim: "2026-12-24" }, "2026-12-14")).toBeNull();
  expect([textoDoPrazo(1), textoDoPrazo(0), textoDoPrazo(-2)]).toEqual(["Termina em 1 dia", "Termina hoje", "Terminou há 2 dias"]);
  const m = modeloDeContrato({ agencia: "Lumen", empresa: "Café", responsavel: "Ana", servicos: ["12 posts"], valorCentavos: 180050, dia: 10, inicio: "2027-01-15", fim: "" });
  expect(m).toMatch(/- 12 posts/);
  expect(m.replace(/\s/g, " ")).toMatch(/R\$ 1\.800,50 por mês, com vencimento todo dia 10/);
  expect(m).toMatch(/prazo indeterminado/);
  // Só os documentos das partes ficam para completar
  expect(m.split(PREENCHER)).toHaveLength(3);
});

it("envia, recebe o aceite por link e avisa do fim", async () => {
  const c = await criarContrato(A, { ...base(), texto: `Contrato com ${PREENCHER}: documento].` });
  await expect(enviarContrato(A, c.id)).rejects.toThrow(/PREENCHER/);
  await expect(mudarStatusContrato(A, c.id, "assinado")).rejects.toThrow(/PREENCHER/);
  expect((await obterContrato(A, c.id))!.status).toBe("rascunho");
  await atualizarContrato(A, c.id, base());
  const { token } = (await enviarContrato(A, c.id))!;
  await expect(atualizarContrato(A, c.id, base())).rejects.toBeInstanceOf(ErroRegra);
  // O link do contrato não abre a página de proposta
  expect(await propostaDoCliente(token)).toBeNull();

  const antigo = (await contratoDoCliente(token))!;
  const aceite = { nome: "Ana Souza", documento: CPF, concordo: true };
  await mudarStatusContrato(A, c.id, "rascunho");
  expect(await contratoDoCliente(token)).toBeNull();
  await new Promise((r) => setTimeout(r, 5));
  await enviarContrato(A, c.id);
  await expect(aceitarContrato(token, { ...aceite, envio: antigo.envio })).rejects.toThrow(/atualizou/);
  const { envio } = (await contratoDoCliente(token))!;
  await expect(aceitarContrato(token, { ...aceite, documento: "123", envio })).rejects.toThrow(/CPF/);
  await expect(aceitarContrato(token, { ...aceite, concordo: false, envio })).rejects.toThrow(/concorda/);
  await expect(aceitarContrato(token, { ...aceite, nome: "Ana", envio })).rejects.toThrow(/nome completo/);
  await aceitarContrato(token, { ...aceite, envio });
  await expect(aceitarContrato(token, { ...aceite, envio })).rejects.toThrow(/já foi aceito/);

  expect(await obterContrato(A, c.id)).toMatchObject({ status: "assinado", assinanteNome: "Ana Souza", assinanteDocumento: CPF });
  expect(JSON.stringify(await contratoDoCliente(token))).not.toContain("529");
  expect(await contratosVencendo(A)).toMatchObject([{ id: c.id, empresa: "Café A" }]);
  await mudarStatusContrato(A, c.id, "encerrado");
  expect(await contratosVencendo(A)).toHaveLength(0);
});

it("não mistura organizações e respeita o papel", async () => {
  const c = await criarContrato(B, { ...base(), clienteId: cliB });
  expect((await listarContratos(A)).some((x) => x.id === c.id)).toBe(false);
  expect(await obterContrato(A, c.id)).toBeNull();
  expect(await enviarContrato(A, c.id)).toBeNull();
  expect(await excluirContrato(A, c.id)).toBe(false);
  await expect(criarContrato(A, { ...base(), clienteId: cliB })).rejects.toBeInstanceOf(ErroRegra);
  await expect(criarContrato(A, { ...base(), fim: base().inicio })).rejects.toThrow(/depois do início/);
  await expect(listarContratos({ ...A, papel: "editor" })).rejects.toBeInstanceOf(SemPermissao);
  await expect(excluirContrato({ ...B, papel: "atendimento" }, c.id)).rejects.toBeInstanceOf(SemPermissao);
});
