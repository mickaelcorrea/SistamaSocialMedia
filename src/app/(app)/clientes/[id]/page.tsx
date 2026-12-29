import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, AtSign, Pencil, Plus, CalendarDays } from "lucide-react";
import { Badge, Card, CardHeader, ClienteLogo, LinkButton } from "@/components/ui";
import { Biblioteca } from "@/components/biblioteca";
import { Tarefas } from "@/components/tarefas";
import { arquivosConfigurados } from "@/server/arquivos";
import { listarArquivos } from "@/server/biblioteca";
import { listarMembros } from "@/server/membros";
import { listarTarefas } from "@/server/tarefas";
import { ExcluirCliente } from "@/components/clientes/excluir";
import { Acessos } from "@/components/clientes/acessos";
import { BioInstagram } from "@/components/clientes/bio-instagram";
import { obterBio } from "@/server/bios";
import { listarAcessos } from "@/server/acessos";
import { cofreConfigurado } from "@/server/cofre";
import { obterContexto } from "@/server/contexto";
import { obterCliente } from "@/server/clientes";
import { listarConteudos } from "@/server/conteudos";
import { hojeSP, infoStatus, NOME_CANAL as CANAL_NOME } from "@/lib/conteudo-ui";
import { pode } from "@/lib/permissions";
import { brlCentavos, dataCurta, dataLonga, CANAL_LABEL } from "@/lib/utils";

const NOME_CANAL: Record<string, string> = { ...CANAL_LABEL, youtube: "YouTube" };
const COR_STATUS = { ativo: "emerald", pausado: "amber", inativo: "zinc" } as const;

export default async function ClientePage({ params }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const ctx = await obterContexto();
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const c = await obterCliente(ator, id);
  if (!c) notFound();
  const veAcessos = pode(ctx.papel, "acesso", "read");
  const [conteudos, tarefas, arquivos, membros, acessos] = await Promise.all([
    listarConteudos(ator, { clienteId: c.id }),
    listarTarefas(ator, { clienteId: c.id }),
    listarArquivos(ator, { clienteId: c.id }),
    listarMembros(ctx.organizacao.id),
    veAcessos ? listarAcessos(ator, c.id) : Promise.resolve([]),
  ]);
  const bio = await obterBio(ator, c.id);
  const posts = conteudos.sort((a, b) => (b.data ?? "9999").localeCompare(a.data ?? "9999"));

  const briefing = [
    ["Público-alvo", c.briefing.publico],
    ["Objetivo principal", c.briefing.objetivos],
    ["Como melhora a vida do cliente", c.briefing.beneficios ?? ""],
    ["Diferencial", c.briefing.diferenciais],
    ["Tom de voz", c.briefing.tomDeVoz],
    ["Concorrentes", c.briefing.concorrentes],
    ["Levar em consideração", c.briefing.cuidados ?? ""],
    ["Não quer ver no perfil", c.briefing.evitar ?? ""],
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
            <LinkButton href={`/clientes/${c.id}/calendario`} variant="secondary">
              <CalendarDays size={16} /> Calendário
            </LinkButton>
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
        <div className="min-w-0 space-y-6 xl:col-span-2">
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
            <CardHeader title="Bio do Instagram" sub="Escreva, veja a prévia e mande para o cliente aprovar" />
            <BioInstagram
              clienteId={c.id}
              empresa={c.empresa}
              usuario={c.instagram}
              cor={c.cor}
              podeEditar={pode(ctx.papel, "conteudo", "update")}
              bio={bio && {
                nome: bio.nome, categoria: bio.categoria, texto: bio.texto, link: bio.link, status: bio.status, versao: bio.versao,
                decisaoNome: bio.decisaoNome, decisaoComentario: bio.decisaoComentario, decisaoVersao: bio.decisaoVersao,
                decididoEm: bio.decididoEm?.toISOString() ?? null,
              }}
            />
          </Card>

          <Card>
            <CardHeader
              title="Conteúdos"
              sub={`${posts.length} no total`}
              action={
                pode(ctx.papel, "conteudo", "create") ? (
                  <LinkButton href={`/conteudos/novo?cliente=${c.id}`} className="h-8 px-3 text-xs">
                    <Plus size={14} /> Novo
                  </LinkButton>
                ) : undefined
              }
            />
            {posts.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-zinc-500">Nenhum conteúdo planejado para este cliente.</p>
            ) : (
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {posts.map((p) => {
                  const st = infoStatus(p.status);
                  return (
                    <li key={p.id}>
                      <Link href={`/conteudos/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <span className="w-16 text-xs text-zinc-500">{p.data ? dataCurta(p.data) : "sem data"}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{p.titulo}</p>
                          <p className="text-xs text-zinc-500">{p.formato} · {CANAL_NOME[p.canal] ?? p.canal} · v{p.versao}</p>
                        </div>
                        <Badge cor={st.cor}>{st.label}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Tarefas" sub="Prazos e responsáveis deste cliente" />
            <Tarefas
              clienteFixo={c.id}
              tarefas={tarefas.map((t) => ({
                id: t.id, titulo: t.titulo, detalhes: t.detalhes, clienteId: t.clienteId, clienteNome: t.clienteNome,
                responsavelId: t.responsavelId, prazo: t.prazo, prioridade: t.prioridade, status: t.status,
              }))}
              clientes={[]}
              membros={membros}
              eu={ctx.usuario.id}
              hoje={hojeSP()}
            />
          </Card>

          <Card>
            <CardHeader title="Arquivos" sub="Logos, fotos, vídeos e documentos" />
            <Biblioteca
              clienteFixo={c.id}
              arquivos={arquivos}
              clientes={[]}
              podeEnviar={pode(ctx.papel, "arquivo", "create")}
              podeExcluir={pode(ctx.papel, "arquivo", "delete")}
              ligado={arquivosConfigurados()}
            />
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          {veAcessos && (
            <Card>
              <CardHeader title="Acessos das redes" sub="Senhas guardadas com criptografia" />
              <Acessos
                clienteId={c.id}
                acessos={acessos.map((a) => ({ id: a.id, rede: a.rede, usuario: a.usuario, observacao: a.observacao, temSenha: a.temSenha }))}
                podeEditar={pode(ctx.papel, "acesso", "update")}
                cofreOk={cofreConfigurado()}
              />
            </Card>
          )}

          <Card>
            <CardHeader title="Contrato" />
            <div className="space-y-3 p-5 text-sm">
              <div className="flex justify-between gap-3"><span className="text-zinc-500">{c.permuta ? "Permuta (equivale a)" : "Valor mensal"}</span><span className="font-medium tabular-nums">{brlCentavos(c.valorMensalCentavos)}</span></div>
              {c.permuta && c.permutaDescricao && <p className="rounded-lg bg-creme/60 px-3 py-2 text-xs dark:bg-zinc-800">Permuta: {c.permutaDescricao}</p>}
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
