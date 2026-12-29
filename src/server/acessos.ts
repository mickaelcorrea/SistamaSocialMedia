import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { acessosCliente, clientes } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { pode } from "@/lib/permissions";
import { SemPermissao, type Ator } from "./clientes";
import { ErroRegra } from "./conteudos";
import { cifrar, decifrar } from "./cofre";

export const REDES_ACESSO = ["instagram", "facebook", "tiktok", "linkedin", "youtube", "outro"] as const;

export const acessoSchema = z.object({
  rede: z.enum(REDES_ACESSO).default("instagram"),
  usuario: z.string().trim().min(1, "Informe o usuário ou e-mail de acesso").max(200, "Use no máximo 200 caracteres no usuário"),
  // Vazio ao editar = mantém a senha atual
  senha: z.string().max(500, "Senha longa demais").default(""),
  observacao: z.string().trim().max(500, "Use no máximo 500 caracteres na observação").default(""),
});
export type AcessoEntrada = z.input<typeof acessoSchema>;

function exigir(ator: Ator, acao: "read" | "update") {
  if (!pode(ator.papel, "acesso", acao)) throw new SemPermissao();
}

const uuidOk = (id: string) => z.uuid().safeParse(id).success;

/** Lista sem a senha: a página só sabe se existe uma senha guardada */
export async function listarAcessos(ator: Ator, clienteId: string) {
  exigir(ator, "read");
  if (!uuidOk(clienteId)) return [];
  return comOrganizacao(ator.organizationId, (tx) =>
    tx
      .select({
        id: acessosCliente.id,
        rede: acessosCliente.rede,
        usuario: acessosCliente.usuario,
        observacao: acessosCliente.observacao,
        temSenha: acessosCliente.senhaCifrada,
        updatedAt: acessosCliente.updatedAt,
      })
      .from(acessosCliente)
      .where(eq(acessosCliente.clienteId, clienteId))
      .orderBy(asc(acessosCliente.createdAt)),
  ).then((ls) => ls.map((l) => ({ ...l, temSenha: l.temSenha !== "" })));
}

export async function salvarAcesso(ator: Ator, clienteId: string, id: string | null, entrada: AcessoEntrada) {
  exigir(ator, "update");
  const d = acessoSchema.parse(entrada);
  if (!uuidOk(clienteId) || (id && !uuidOk(id))) return null;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [c] = await tx.select({ id: clientes.id }).from(clientes).where(eq(clientes.id, clienteId));
    if (!c) return null;
    if (id) {
      const [a] = await tx
        .update(acessosCliente)
        .set({ rede: d.rede, usuario: d.usuario, observacao: d.observacao, atualizadoPor: ator.userId, ...(d.senha ? { senhaCifrada: cifrar(d.senha) } : {}) })
        .where(and(eq(acessosCliente.id, id), eq(acessosCliente.clienteId, clienteId)))
        .returning({ id: acessosCliente.id });
      return a ?? null;
    }
    if (!d.senha) throw new ErroRegra("Informe a senha.");
    const [a] = await tx
      .insert(acessosCliente)
      .values({ organizationId: ator.organizationId, clienteId, rede: d.rede, usuario: d.usuario, observacao: d.observacao, senhaCifrada: cifrar(d.senha), atualizadoPor: ator.userId })
      .returning({ id: acessosCliente.id });
    return a;
  });
}

/** Abre a senha de um acesso e registra quem viu */
export async function revelarSenha(ator: Ator, id: string) {
  exigir(ator, "read");
  if (!uuidOk(id)) return null;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [a] = await tx
      .update(acessosCliente)
      // Ver a senha não conta como alteração: updatedAt fica como estava
      .set({ vistoPor: ator.userId, vistoEm: new Date(), updatedAt: sql`${acessosCliente.updatedAt}` })
      .where(eq(acessosCliente.id, id))
      .returning({ senhaCifrada: acessosCliente.senhaCifrada });
    return a ? decifrar(a.senhaCifrada) : null;
  });
}

export async function excluirAcesso(ator: Ator, id: string) {
  exigir(ator, "update");
  if (!uuidOk(id)) return null;
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [a] = await tx.delete(acessosCliente).where(eq(acessosCliente.id, id)).returning({ id: acessosCliente.id });
    return a ?? null;
  });
}
