import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { arquivos, clientes, conteudos, member, organization } from "@/db/schema";
import { comOrganizacao } from "@/db/tenant";
import { documentoValido } from "@/lib/contrato";
import { pode } from "@/lib/permissions";
import { SemPermissao, type Ator } from "./clientes";
import { ErroRegra } from "./conteudos";

// O Better Auth guarda os dados extras da organização como texto JSON em "metadata"
export function lerMetadata(texto: string | null): Record<string, unknown> {
  try {
    const m: unknown = JSON.parse(texto ?? "{}");
    return m && typeof m === "object" && !Array.isArray(m) ? (m as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
export const documentoDe = (metadata: string | null) => {
  const d = lerMetadata(metadata).documento;
  return typeof d === "string" ? d : "";
};

const agenciaSchema = z.object({
  nome: z.string().trim().min(2, "Escreva o nome da agência").max(80, "Use no máximo 80 letras no nome"),
  documento: z.string().trim().max(30),
});
export type AgenciaEntrada = z.input<typeof agenciaSchema>;

export async function atualizarAgencia(ator: Ator, entrada: AgenciaEntrada) {
  if (!pode(ator.papel, "organization", "update")) throw new SemPermissao();
  const d = agenciaSchema.parse(entrada);
  const documento = d.documento ? documentoValido(d.documento) : "";
  if (documento === null) throw new ErroRegra("Confira o CNPJ ou CPF.");
  await db.transaction(async (tx) => {
    const [o] = await tx.select({ metadata: organization.metadata }).from(organization).where(eq(organization.id, ator.organizationId)).for("update").limit(1);
    if (!o) throw new ErroRegra("Agência não encontrada.");
    await tx
      .update(organization)
      .set({ name: d.nome, metadata: JSON.stringify({ ...lerMetadata(o.metadata), documento }) })
      .where(eq(organization.id, ator.organizationId));
  });
}

/** Quanto a agência já usa: clientes, pessoas e espaço dos arquivos */
export async function usoDaAgencia(ator: Ator) {
  const pessoas = await db.$count(member, eq(member.organizationId, ator.organizationId));
  return comOrganizacao(ator.organizationId, async (tx) => {
    const [a] = await tx.select({ total: sql<string>`coalesce(sum(${arquivos.tamanho}), 0)` }).from(arquivos);
    const [m] = await tx
      .select({ total: sql<string>`coalesce(sum((item->>'tamanho')::bigint), 0)` })
      .from(sql`${conteudos}, jsonb_array_elements(${conteudos.midias}) as item`);
    return { pessoas, clientes: await tx.$count(clientes), bytes: Number(a.total) + Number(m.total) };
  });
}
