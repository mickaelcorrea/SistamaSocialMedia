import { redirect } from "next/navigation";
import { EditorConteudo } from "@/components/conteudos/editor";
import { NovaVisita } from "@/components/nova-visita";
import { obterContexto } from "@/server/contexto";
import { listarClientes } from "@/server/clientes";
import { arquivosConfigurados } from "@/server/arquivos";
import { listarMembros } from "@/server/membros";
import { pode } from "@/lib/permissions";

export default async function NovoConteudoPage({ searchParams }: PageProps<"/conteudos/novo">) {
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "conteudo", "create")) redirect("/conteudos");
  const sp = await searchParams;
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [clientes, membros] = await Promise.all([listarClientes(ator), listarMembros(ctx.organizacao.id)]);
  if (clientes.length === 0) redirect("/clientes/novo");
  const clienteId = typeof sp.cliente === "string" && clientes.some((c) => c.id === sp.cliente) ? sp.cliente : "";
  const data = typeof sp.data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.data) ? sp.data : "";

  return (
    <NovaVisita>
      <EditorConteudo
        inicial={{
          clienteId, titulo: "", formato: "Post", canal: "instagram", data, hora: "", pilar: "", funil: "Topo",
          legenda: "", hashtags: "", cta: "", responsavelId: ctx.usuario.id, status: "ideia", versao: 1, versaoEnviada: null, checklist: [], midias: [],
        }}
        opcoes={{
          clientes: clientes.map((x) => ({ id: x.id, nome: x.empresa, cor: x.cor, pilares: x.briefing.pilares })),
          membros,
          podeEditar: true,
          podeExcluir: false,
          podeAnexar: arquivosConfigurados(),
        }}
      />
    </NovaVisita>
  );
}
