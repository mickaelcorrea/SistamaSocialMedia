import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, AtSign, Link2, FileText, Pencil } from "lucide-react";
import {
  Badge, Card, CardHeader, ClienteLogo, LinkButton, StatusBadge, Avatar,
} from "@/components/ui";
import { clientes, conteudos, tarefas, arquivos, getCliente, getUsuario, linksAprovacao } from "@/lib/mock";
import { brl, dataCurta, dataLonga, CANAL_LABEL } from "@/lib/utils";

export function generateStaticParams() {
  return clientes.map((c) => ({ id: c.id }));
}

export default async function ClientePage({ params }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const c = getCliente(id);
  if (!c) notFound();

  const posts = conteudos.filter((p) => p.clienteId === c.id).sort((a, b) => b.data.localeCompare(a.data));
  const tars = tarefas.filter((t) => t.clienteId === c.id);
  const arqs = arquivos.filter((a) => a.clienteId === c.id);
  const token = Object.entries(linksAprovacao).find(([, v]) => v.clienteId === c.id)?.[0];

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
              <Badge cor={c.status === "ativo" ? "emerald" : "amber"}>{c.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              {c.segmento} · cliente desde {dataLonga(c.inicio)}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5"><Mail size={14} /> {c.email}</span>
              <span className="inline-flex items-center gap-1.5"><Phone size={14} /> {c.whatsapp}</span>
              <span className="inline-flex items-center gap-1.5"><AtSign size={14} /> {c.instagram}</span>
            </div>
          </div>
          <div className="flex gap-2">
            {token && (
              <LinkButton href={`/aprovar/${token}`} variant="secondary" target="_blank">
                <Link2 size={16} /> Link de aprovação
              </LinkButton>
            )}
            <LinkButton href="#" variant="secondary">
              <Pencil size={16} /> Editar
            </LinkButton>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Briefing" sub="Usado como contexto pela IA ao gerar conteúdos" />
            <dl className="grid gap-5 p-5 sm:grid-cols-2">
              {[
                ["Público-alvo", c.briefing.publico],
                ["Objetivos", c.briefing.objetivos],
                ["Tom de voz", c.briefing.tomDeVoz],
                ["Diferenciais", c.briefing.diferenciais],
                ["Concorrentes", c.briefing.concorrentes],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">{k}</dt>
                  <dd className="mt-1 text-sm">{v}</dd>
                </div>
              ))}
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">Pilares editoriais</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {c.briefing.pilares.map((p) => (
                    <Badge key={p} cor="brand">{p}</Badge>
                  ))}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Conteúdos" sub={`${posts.length} no total`} action={<LinkButton href="/conteudos/novo" className="h-8 px-3 text-xs">Novo</LinkButton>} />
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {posts.map((p) => (
                <li key={p.id}>
                  <Link href={`/conteudos/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <span className="w-14 text-xs text-zinc-500">{dataCurta(p.data)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.titulo}</p>
                      <p className="text-xs text-zinc-500">{p.formato} · {CANAL_LABEL[p.canal]} · v{p.versao}</p>
                    </div>
                    <StatusBadge status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Contrato" />
            <div className="space-y-3 p-5 text-sm">
              <div className="flex justify-between"><span className="text-zinc-500">Valor mensal</span><span className="font-medium">{brl(c.valor)}</span></div>
              <div className="flex justify-between"><span className="text-zinc-500">Vencimento</span><span>Todo dia {c.vencimento}</span></div>
              <div>
                <p className="mb-1.5 text-zinc-500">Serviços incluídos</p>
                <ul className="space-y-1">
                  {c.servicos.map((s) => <li key={s}>• {s}</li>)}
                </ul>
              </div>
              <div>
                <p className="mb-1.5 text-zinc-500">Canais</p>
                <div className="flex flex-wrap gap-1.5">{c.canais.map((k) => <Badge key={k}>{CANAL_LABEL[k]}</Badge>)}</div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Identidade visual" />
            <div className="p-5">
              <div className="flex gap-2">
                {c.paleta.map((cor) => (
                  <div key={cor} className="flex-1">
                    <div className="h-12 rounded-lg border border-zinc-200 dark:border-zinc-700" style={{ background: cor }} />
                    <p className="mt-1 text-center font-mono text-[10px] text-zinc-500">{cor}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Tarefas" />
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {tars.length === 0 && <li className="px-5 py-4 text-sm text-zinc-500">Nenhuma tarefa.</li>}
              {tars.map((t) => {
                const u = getUsuario(t.responsavelId)!;
                return (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                    <Avatar iniciais={u.iniciais} cor={u.cor} size="sm" />
                    <span className={t.status === "feito" ? "flex-1 text-zinc-400 line-through" : "flex-1"}>{t.titulo}</span>
                    <span className="text-xs text-zinc-500">{dataCurta(t.prazo)}</span>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Arquivos" action={<Link href="/biblioteca" className="text-xs font-medium text-brand-600 dark:text-brand-300">Biblioteca</Link>} />
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {arqs.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <FileText size={16} className="text-zinc-400" />
                  <span className="flex-1 truncate">{a.nome}</span>
                  <span className="text-xs text-zinc-500">{a.pasta}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
