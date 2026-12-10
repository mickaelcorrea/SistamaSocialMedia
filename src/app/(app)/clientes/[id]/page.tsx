import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, AtSign, Pencil, Layers, ListTodo, FolderOpen } from "lucide-react";
import { Badge, Card, CardHeader, ClienteLogo, LinkButton } from "@/components/ui";
import { ExcluirCliente } from "@/components/clientes/excluir";
import { obterContexto } from "@/server/contexto";
import { obterCliente } from "@/server/clientes";
import { pode } from "@/lib/permissions";
import { brlCentavos, dataLonga, CANAL_LABEL } from "@/lib/utils";

const NOME_CANAL: Record<string, string> = { ...CANAL_LABEL, youtube: "YouTube" };
const COR_STATUS = { ativo: "emerald", pausado: "amber", inativo: "zinc" } as const;

export default async function ClientePage({ params }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const ctx = await obterContexto();
  const c = await obterCliente({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel }, id);
  if (!c) notFound();

  const briefing = [
    ["Público-alvo", c.briefing.publico],
    ["Objetivos", c.briefing.objetivos],
    ["Tom de voz", c.briefing.tomDeVoz],
    ["Diferenciais", c.briefing.diferenciais],
    ["Concorrentes", c.briefing.concorrentes],
  ] as const;
  const briefingVazio = briefing.every(([, v]) => !v) && c.briefing.pilares.length === 0;

  return (
    <>
      <Link href="/clientes" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
        <ArrowLeft size={16} /> Clientes
      </Link>

      <Card className="mb-6 p-6">
        <div className="flex flex-wrap items-start gap-4">
          <ClienteLogo nome={c.empresa} cor={c.cor} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{c.empresa}</h1>
              <Badge cor={COR_STATUS[c.status]}>{c.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              {[c.segmento, c.inicio && `cliente desde ${dataLonga(c.inicio)}`].filter(Boolean).join(" · ") || "Sem segmento informado"}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              {c.responsavel && <span>{c.responsavel}</span>}
              {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 hover:text-vinho"><Mail size={14} /> {c.email}</a>}
              {c.whatsapp && <span className="inline-flex items-center gap-1.5"><Phone size={14} /> {c.whatsapp}</span>}
              {c.instagram && <span className="inline-flex items-center gap-1.5"><AtSign size={14} /> {c.instagram.replace(/^@/, "")}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {pode(ctx.papel, "cliente", "update") && (
              <LinkButton href={`/clientes/${c.id}/editar`} variant="secondary">
                <Pencil size={16} /> Editar
              </LinkButton>
            )}
            {pode(ctx.papel, "cliente", "delete") && <ExcluirCliente id={c.id} nome={c.empresa} />}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Briefing" sub="Usado como contexto pela IA ao gerar conteúdos" />
            {briefingVazio ? (
              <p className="px-5 py-8 text-center text-sm text-zinc-500">
                Briefing ainda não preenchido.{" "}
                {pode(ctx.papel, "cliente", "update") && (
                  <Link href={`/clientes/${c.id}/editar`} className="font-medium text-vinho dark:text-brand-300">Preencher agora</Link>
                )}
              </p>
            ) : (
              <dl className="grid gap-5 p-5 sm:grid-cols-2">
                {briefing.filter(([, v]) => v).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">{k}</dt>
                    <dd className="mt-1 whitespace-pre-line text-sm">{v}</dd>
                  </div>
                ))}
                {c.briefing.pilares.length > 0 && (
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">Pilares editoriais</dt>
                    <dd className="mt-1.5 flex flex-wrap gap-1.5">
                      {c.briefing.pilares.map((p) => <Badge key={p} cor="brand">{p}</Badge>)}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </Card>

          <Card>
            <CardHeader title="Conteúdos, tarefas e arquivos" sub="Chegam na próxima etapa do desenvolvimento" />
            <div className="grid gap-4 p-5 sm:grid-cols-3">
              {[
                { icon: Layers, t: "Conteúdos", d: "Calendário e aprovações deste cliente" },
                { icon: ListTodo, t: "Tarefas", d: "Prazos e responsáveis" },
                { icon: FolderOpen, t: "Arquivos", d: "Fotos, vídeos e identidade visual" },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t} className="rounded-lg border border-dashed border-zinc-300 p-4 text-sm dark:border-zinc-700">
                  <Icon size={18} className="text-zinc-400" />
                  <p className="mt-2 font-medium">{t}</p>
                  <p className="text-xs text-zinc-500">{d}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Contrato" />
            <div className="space-y-3 p-5 text-sm">
              <div className="flex justify-between"><span className="text-zinc-500">Valor mensal</span><span className="font-medium tabular-nums">{brlCentavos(c.valorMensalCentavos)}</span></div>
              <div className="flex justify-between"><span className="text-zinc-500">Vencimento</span><span>{c.vencimentoDia ? `Todo dia ${c.vencimentoDia}` : "Não definido"}</span></div>
              {c.servicos.length > 0 && (
                <div>
                  <p className="mb-1.5 text-zinc-500">Serviços incluídos</p>
                  <ul className="space-y-1">{c.servicos.map((s) => <li key={s}>• {s}</li>)}</ul>
                </div>
              )}
              <div>
                <p className="mb-1.5 text-zinc-500">Canais</p>
                {c.canais.length ? (
                  <div className="flex flex-wrap gap-1.5">{c.canais.map((k) => <Badge key={k}>{NOME_CANAL[k] ?? k}</Badge>)}</div>
                ) : (
                  <p className="text-zinc-400">Nenhum canal marcado</p>
                )}
              </div>
            </div>
          </Card>

          {c.paleta.length > 0 && (
            <Card>
              <CardHeader title="Identidade visual" />
              <div className="flex gap-2 p-5">
                {c.paleta.map((cor) => (
                  <div key={cor} className="flex-1">
                    <div className="h-12 rounded-lg border border-zinc-200 dark:border-zinc-700" style={{ background: cor }} />
                    <p className="mt-1 text-center font-mono text-[10px] text-zinc-500">{cor}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
