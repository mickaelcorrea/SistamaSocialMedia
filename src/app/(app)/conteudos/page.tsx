import { Plus } from "lucide-react";
import { LinkButton, PageHeader } from "@/components/ui";
import { Kanban } from "@/components/conteudos/kanban";
import { FiltroCliente } from "@/components/conteudos/filtro-cliente";
import { obterContexto } from "@/server/contexto";
import { listarClientes } from "@/server/clientes";
import { listarConteudos } from "@/server/conteudos";
import { pode } from "@/lib/permissions";
import { paraItem } from "@/lib/conteudo-ui";

export default async function ConteudosPage({ searchParams }: PageProps<"/conteudos">) {
  const ctx = await obterContexto();
  const sp = await searchParams;
  const clienteId = typeof sp.cliente === "string" ? sp.cliente : "";
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [itens, clientes] = await Promise.all([listarConteudos(ator, { clienteId }), listarClientes(ator)]);

  return (
    <>
      <PageHeader
        title="Produção de conteúdo"
        sub={pode(ctx.papel, "conteudo", "update") ? "Arraste os cards entre as etapas do fluxo" : "Acompanhe as etapas de cada peça"}
        actions={
          <>
            <FiltroCliente clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa }))} valor={clienteId} />
            {pode(ctx.papel, "conteudo", "create") && clientes.length > 0 && (
              <LinkButton href={clienteId ? `/conteudos/novo?cliente=${clienteId}` : "/conteudos/novo"}>
                <Plus size={16} /> Novo conteúdo
              </LinkButton>
            )}
          </>
        }
      />
      {clientes.length === 0 ? (
        <p className="py-10 text-center text-sm text-zinc-500">Cadastre um cliente primeiro para começar a planejar conteúdos.</p>
      ) : (
        <Kanban itens={itens.map(paraItem)} podeEditar={pode(ctx.papel, "conteudo", "update")} />
      )}
    </>
  );
}
