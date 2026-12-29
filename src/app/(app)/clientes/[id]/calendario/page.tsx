import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { LinkButton, PageHeader } from "@/components/ui";
import { Calendario } from "@/components/conteudos/calendario";
import { obterContexto } from "@/server/contexto";
import { obterCliente } from "@/server/clientes";
import { listarConteudos } from "@/server/conteudos";
import { pode } from "@/lib/permissions";
import { periodoDoCalendario } from "@/lib/calendario";
import { hojeSP, paraItem } from "@/lib/conteudo-ui";

/** Calendário editorial de um cliente só. O calendário geral continua em /calendario. */
export default async function CalendarioDoClientePage({ params, searchParams }: PageProps<"/clientes/[id]/calendario">) {
  const [{ id }, sp, ctx] = await Promise.all([params, searchParams, obterContexto()]);
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const c = await obterCliente(ator, id);
  if (!c) notFound();

  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const hoje = hojeSP();
  const { vista, mes, semana, de, ate } = periodoDoCalendario(s, hoje);
  const filtros = { clienteId: c.id, canal: s("canal"), status: s("status") };
  const [itens, semData] = await Promise.all([
    listarConteudos(ator, { ...filtros, de, ate }),
    listarConteudos(ator, { ...filtros, semData: true }),
  ]);
  const podeEditar = pode(ctx.papel, "conteudo", "update");
  const podeCriar = pode(ctx.papel, "conteudo", "create");

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <Link href={`/clientes/${c.id}`} className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
          <ArrowLeft size={16} /> {c.empresa}
        </Link>
        <Link href="/calendario" className="text-zinc-500 underline-offset-2 hover:text-vinho hover:underline">Ver calendário de todos os clientes</Link>
      </div>
      <PageHeader
        title={`Calendário · ${c.empresa}`}
        sub={podeEditar ? "Arraste um conteúdo para outro dia para reagendar" : "Publicações planejadas deste cliente"}
        actions={
          podeCriar ? (
            <LinkButton href={`/conteudos/novo?cliente=${c.id}`}>
              <Plus size={16} /> Novo conteúdo
            </LinkButton>
          ) : undefined
        }
      />
      <Calendario
        itens={itens.map(paraItem)}
        semData={semData.map(paraItem)}
        clientes={[{ id: c.id, nome: c.empresa }]}
        vista={vista}
        mes={mes}
        semana={semana}
        hoje={hoje}
        filtros={filtros}
        clienteFixo
        podeEditar={podeEditar}
        podeCriar={podeCriar}
      />
    </>
  );
}
