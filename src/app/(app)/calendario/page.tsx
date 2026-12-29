import { Plus } from "lucide-react";
import { LinkButton, PageHeader } from "@/components/ui";
import { Calendario } from "@/components/conteudos/calendario";
import { periodoDoCalendario } from "@/lib/calendario";
import { obterContexto } from "@/server/contexto";
import { listarClientes } from "@/server/clientes";
import { listarConteudos } from "@/server/conteudos";
import { pode } from "@/lib/permissions";
import { hojeSP, paraItem } from "@/lib/conteudo-ui";

export default async function CalendarioPage({ searchParams }: PageProps<"/calendario">) {
  const ctx = await obterContexto();
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const hoje = hojeSP();

  const { vista, mes, semana, de, ate } = periodoDoCalendario(s, hoje);

  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const filtros = { clienteId: s("cliente"), canal: s("canal"), status: s("status") };
  const [itens, semData, clientes] = await Promise.all([
    listarConteudos(ator, { ...filtros, de, ate }),
    listarConteudos(ator, { ...filtros, semData: true }),
    listarClientes(ator),
  ]);
  const podeEditar = pode(ctx.papel, "conteudo", "update");

  return (
    <>
      <PageHeader
        title="Calendário editorial"
        sub={podeEditar ? "Arraste um conteúdo para outro dia para reagendar" : "Publicações planejadas de todos os clientes"}
        actions={
          pode(ctx.papel, "conteudo", "create") && clientes.length > 0 ? (
            <LinkButton href="/conteudos/novo">
              <Plus size={16} /> Novo conteúdo
            </LinkButton>
          ) : undefined
        }
      />
      <Calendario
        itens={itens.map(paraItem)}
        semData={semData.map(paraItem)}
        clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa }))}
        vista={vista}
        mes={mes}
        semana={semana}
        hoje={hoje}
        filtros={filtros}
        podeEditar={podeEditar}
        podeCriar={pode(ctx.papel, "conteudo", "create")}
      />
    </>
  );
}
