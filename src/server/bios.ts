import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { biosInstagram, clientes } from "@/db/schema";
import { comOrganizacao, type Tx } from "@/db/tenant";
import { pode } from "@/lib/permissions";
import { LIMITES_BIO } from "@/lib/bio";
import { SemPermissao, type Ator } from "./clientes";
import { abrirLink, ErroRegra } from "./conteudos";

/*
  Bio do Instagram: a equipe escreve, envia, e o cliente aprova ou pede alteração pelo mesmo
  link de aprovação dos conteúdos. Mudar o texto depois de enviado cria uma versão nova,
  e a aprovação antiga deixa de valer.
*/

export const bioSchema = z.object({
  nome: z.string().trim().max(LIMITES_BIO.nome, `O nome pode ter até ${LIMITES_BIO.nome} caracteres`).default(""),
  categoria: z.string().trim().max(LIMITES_BIO.categoria, `A categoria pode ter até ${LIMITES_BIO.categoria} caracteres`).default(""),
  // O Instagram conta quebras de linha; não tiramos espaços do meio
  texto: z.string().max(LIMITES_BIO.texto, `A bio pode ter até ${LIMITES_BIO.texto} caracteres`).default("").transform((t) => t.trim()),
  link: z
    .string()
    .trim()
    .max(LIMITES_BIO.link, "Link longo demais")
    .refine((l) => !l || /^(https?:\/\/)?[^\s/$.?#][^\s]*\.[^\s]+$/i.test(l), "Link inválido")
    .default(""),
});
export type BioEntrada = z.input<typeof bioSchema>;

const decisaoBioSchema = z
  .object({
    versao: z.coerce.number().int().min(1),
    decisao: z.enum(["aprovado", "alteracao"]),
    nome: z.string().trim().min(2, "Informe seu nome").max(80),
    comentario: z.string().trim().max(2000).default(""),
  })
  .refine((d) => d.decisao === "aprovado" || d.comentario.length > 0, { message: "Conte o que precisa mudar", path: ["comentario"] });

function exigir(ator: Ator, acao: "read" | "update") {
  if (!pode(ator.papel, "conteudo", acao)) throw new SemPermissao();
}
const uuidOk = (id: string) => z.uuid().safeParse(id).success;

const daCliente = (tx: Tx, clienteId: string) =>
  tx.select().from(biosInstagram).where(eq(biosInstagram.clienteId, clienteId)).limit(1).then((r) => r[0] ?? null);

export async function obterBio(ator: Ator, clienteId: string) {
  exigir(ator, "read");
  if (!uuidOk(clienteId)) return null;
  return comOrganizacao(ator.organizationId, (tx) => daCliente(tx, clienteId));
}

/** Salva o texto e, se pedido, envia para o cliente aprovar */
export async function salvarBio(ator: Ator, clienteId: string, entrada: BioEntrada, enviar = false) {
  exigir(ator, "update");
  const d = bioSchema.parse(entrada);
  if (!uuidOk(clienteId)) return null;
  if (enviar && !d.texto) throw new ErroRegra("Escreva a bio antes de enviar.");
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [c] = await tx.select({ id: clientes.id }).from(clientes).where(eq(clientes.id, clienteId));
    if (!c) return null;
    const atual = await daCliente(tx, clienteId);
    if (!atual) {
      const [nova] = await tx
        .insert(biosInstagram)
        .values({
          ...d, organizationId: ator.organizationId, clienteId, atualizadoPor: ator.userId,
          status: enviar ? "aguardando" : "rascunho", enviadoEm: enviar ? new Date() : null,
        })
        .returning();
      return nova;
    }
    const mudou = (["nome", "categoria", "texto", "link"] as const).some((k) => atual[k] !== d[k]);
    // Já foi mostrada ao cliente: o texto novo é outra versão
    const novaVersao = mudou && atual.status !== "rascunho";
    const status = enviar ? "aguardando" : mudou ? "rascunho" : atual.status;
    const [b] = await tx
      .update(biosInstagram)
      .set({
        ...d, status, atualizadoPor: ator.userId,
        versao: novaVersao ? atual.versao + 1 : atual.versao,
        ...(enviar ? { enviadoEm: new Date() } : {}),
      })
      .where(eq(biosInstagram.id, atual.id))
      .returning();
    return b;
  });
}

/** Para a página pública: só a bio que está esperando resposta */
export async function bioAguardando(tx: Tx, clienteId: string) {
  const b = await daCliente(tx, clienteId);
  return b && b.status === "aguardando" ? { versao: b.versao, nome: b.nome, categoria: b.categoria, texto: b.texto, link: b.link } : null;
}

export async function decidirBioPeloLink(token: string, entrada: z.input<typeof decisaoBioSchema>) {
  const d = decisaoBioSchema.parse(entrada);
  const link = await abrirLink(token);
  if (!link) throw new ErroRegra("Este link expirou ou foi revogado. Peça um novo para a agência.");
  return comOrganizacao(link.organizationId, async (tx) => {
    const b = await daCliente(tx, link.clienteId);
    if (!b || b.status !== "aguardando") throw new ErroRegra("A bio não está mais aguardando aprovação.");
    if (b.versao !== d.versao) throw new ErroRegra("A agência atualizou a bio. Recarregue a página para ver a versão nova.");
    await tx
      .update(biosInstagram)
      .set({
        status: d.decisao, decisaoNome: d.nome, decisaoComentario: d.comentario || null, decisaoVersao: d.versao, decididoEm: new Date(),
        // Resposta do cliente não conta como edição da equipe
        updatedAt: b.updatedAt,
      })
      .where(and(eq(biosInstagram.id, b.id), eq(biosInstagram.versao, d.versao)));
    return { status: d.decisao };
  });
}

/** Bios que pedem atenção: esperando o cliente ou com alteração pedida */
export async function listarBiosEmAndamento(ator: Ator) {
  exigir(ator, "read");
  return comOrganizacao(ator.organizationId, (tx) =>
    tx
      .select({ clienteId: biosInstagram.clienteId, status: biosInstagram.status, versao: biosInstagram.versao, empresa: clientes.empresa, cor: clientes.cor, comentario: biosInstagram.decisaoComentario })
      .from(biosInstagram)
      .innerJoin(clientes, eq(clientes.id, biosInstagram.clienteId))
      .where(inArray(biosInstagram.status, ["aguardando", "alteracao"]))
      .orderBy(asc(clientes.empresa)),
  );
}
