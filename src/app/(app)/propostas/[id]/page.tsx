import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { NovaVisita } from "@/components/nova-visita";
import { AcoesProposta } from "@/components/propostas/acoes";
import { Documento } from "@/components/propostas/documento";
import { EditorProposta } from "@/components/propostas/editor";
import { Badge } from "@/components/ui";
import { hojeSP } from "@/lib/conteudo-ui";
import { pode } from "@/lib/permissions";
import { rotulo } from "@/lib/proposta";
import { listarClientes } from "@/server/clientes";
import { obterContexto } from "@/server/contexto";
import { listarServicos, obterProposta } from "@/server/propostas";

const quando = (d: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }).format(d);

export default async function PropostaPage({ params }: PageProps<"/propostas/[id]">) {
  const { id } = await params;
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "proposta", "read")) notFound();
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const p = await obterProposta(ator, id);
  if (!p) notFound();
  const podeEditar = pode(ctx.papel, "proposta", "update");
  const editando = p.status === "rascunho" && podeEditar;
  const [clientes, servicos] = editando ? await Promise.all([listarClientes(ator), listarServicos(ator)]) : [[], []];
  const r = rotulo(p, hojeSP());

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <Link href="/propostas" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft size={16} /> Propostas</Link>
        <Badge cor={r.cor}>{r.label}</Badge>
        {p.enviadaEm && p.status !== "rascunho" && <span className="text-xs text-zinc-500">Enviada em {quando(p.enviadaEm)}</span>}
      </div>
      <NovaVisita>
        <AcoesProposta
          key={p.status}
          id={p.id}
          status={p.status}
          temCliente={!!p.clienteId}
          podeEditar={podeEditar}
          podeExcluir={pode(ctx.papel, "proposta", "delete")}
          podeCadastrar={pode(ctx.papel, "cliente", "create")}
        />
      </NovaVisita>
      {p.respondidaEm && (
        <div className="mb-4 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800 print:hidden dark:bg-brand-900/40 dark:text-brand-100">
          <p>{p.status === "aprovada" ? "Aprovada" : "Recusada"} {p.respostaNome ? `por ${p.respostaNome}, pelo link,` : "(registrado pela equipe)"} em {quando(p.respondidaEm)}.</p>
          {p.respostaComentario && <p className="mt-1 whitespace-pre-line break-words">“{p.respostaComentario}”</p>}
          {p.clienteId && p.status === "aprovada" && <Link href={`/clientes/${p.clienteId}`} className="mt-1 block font-medium underline">Ver o cliente</Link>}
          {p.clienteId && p.status === "aprovada" && pode(ctx.papel, "contrato", "create") && <Link href={`/contratos/novo?cliente=${p.clienteId}`} className="mt-1 block font-medium underline">Fazer o contrato</Link>}
        </div>
      )}
      {editando ? (
        <NovaVisita>
          <EditorProposta
            id={p.id}
            clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa }))}
            servicos={servicos}
            valores={{
              clienteId: p.clienteId ?? "", empresa: p.empresa, contato: p.contato, whatsapp: p.whatsapp, titulo: p.titulo,
              descricao: p.descricao, condicoes: p.condicoes, validade: p.validade, itens: p.itens,
            }}
          />
        </NovaVisita>
      ) : (
        <div className="max-w-3xl print:max-w-none"><Documento d={{ ...p, agencia: ctx.organizacao.nome }} /></div>
      )}
    </>
  );
}
