import Link from "next/link";
import { Badge, Card, CardHeader, ClienteLogo, PageHeader } from "@/components/ui";
import { GerenciarLinks } from "@/components/conteudos/links";
import { NovaVisita } from "@/components/nova-visita";
import { BotaoWhats, ComWhats } from "@/components/conteudos/whatsapp";
import { obterContexto } from "@/server/contexto";
import { listarClientes } from "@/server/clientes";
import { listarConteudos, listarDecisoes, listarLinks } from "@/server/conteudos";
import { pode } from "@/lib/permissions";
import { hojeSP, infoStatus, NOME_CANAL } from "@/lib/conteudo-ui";
import { dataCurta, diffDias } from "@/lib/utils";

const quando = (d: Date) =>
  d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

export default async function AprovacoesPage() {
  const ctx = await obterContexto();
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [todos, links, decisoes, clientes] = await Promise.all([
    listarConteudos(ator),
    listarLinks(ator),
    listarDecisoes(ator, 30),
    listarClientes(ator),
  ]);
  const aguardando = todos.filter((c) => c.status === "aguardando");
  const alteracao = todos.filter((c) => c.status === "alteracao");
  const naoEnviados = todos
    .filter((c) => ["ideia", "planejamento", "producao", "revisao"].includes(c.status))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const podeEnviar = pode(ctx.papel, "conteudo", "update");
  const podeLink = pode(ctx.papel, "link", "create");
  const pendentes = [...aguardando, ...alteracao];
  const hoje = hojeSP();
  const comPendencia = new Set(aguardando.map((c) => c.clienteId));

  return (
    <NovaVisita>
    <ComWhats>
      <PageHeader title="Aprovações" sub="O que está com os clientes, os links de aprovação e o histórico de decisões" />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
        <Card>
          <CardHeader title="Com o cliente ou voltando para ajustes" sub={`${aguardando.length} aguardando · ${alteracao.length} com alteração pedida`} />
          {pendentes.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-zinc-500">
              Nada com o cliente agora.{naoEnviados.length > 0 && " Escolha um conteúdo abaixo e clique em “Enviar para aprovação”."}
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {pendentes.map((p) => {
                const st = infoStatus(p.status);
                const dias = p.data ? diffDias(p.data, hoje) : null;
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-end gap-3 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <Link href={`/conteudos/${p.id}`} className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-4">
                      <ClienteLogo nome={p.clienteNome} cor={p.clienteCor} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.titulo}</p>
                        <p className="text-xs text-zinc-500">
                          {p.clienteNome} · {p.formato} · {NOME_CANAL[p.canal] ?? p.canal} · v{p.versao}
                        </p>
                      </div>
                      {dias !== null && (
                        <Badge cor={dias < 0 ? "rose" : dias <= 2 ? "amber" : "zinc"}>
                          {dias < 0 ? "Data já passou" : `Publica ${dataCurta(p.data!)}`}
                        </Badge>
                      )}
                      <Badge cor={st.cor}>{st.label}</Badge>
                    </Link>
                    {podeLink && p.status === "aguardando" && <BotaoWhats conteudoId={p.id} />}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {naoEnviados.length > 0 && (
          <Card>
            <CardHeader title="Ainda não enviados ao cliente" sub="O cliente só vê depois que você enviar" />
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {naoEnviados.slice(0, 20).map((p) => {
                const st = infoStatus(p.status);
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-end gap-3 px-5 py-3">
                    <Link href={`/conteudos/${p.id}`} className="flex min-w-0 flex-1 basis-64 items-center gap-4">
                      <ClienteLogo nome={p.clienteNome} cor={p.clienteCor} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.titulo}</p>
                        <p className="text-xs text-zinc-500">
                          {p.clienteNome} · {p.formato} · {p.midias.length === 0 ? "sem arquivo" : `${p.midias.length} arquivo(s)`}
                        </p>
                      </div>
                      <Badge cor={st.cor}>{st.label}</Badge>
                    </Link>
                    {podeEnviar && <BotaoWhats conteudoId={p.id} novo />}
                  </li>
                );
              })}
            </ul>
            {naoEnviados.length > 20 && <p className="px-5 py-3 text-xs text-zinc-500">Mostrando os 20 mais recentes. Os outros estão em Conteúdos.</p>}
          </Card>
        )}
        </div>

        <GerenciarLinks
          agencia={ctx.organizacao.nome}
          podeCriar={podeLink}
          podeRevogar={pode(ctx.papel, "link", "revoke")}
          clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa, pendentes: comPendencia.has(c.id) }))}
          links={links.map(({ l, cliente, telefone, responsavel }) => ({ id: l.id, token: l.token, cliente, telefone, responsavel, pendentes: aguardando.filter((c) => c.clienteId === l.clienteId).length, expira: l.expiraEm.toISOString().slice(0, 10) }))}
        />

        <Card className="xl:col-span-3">
          <CardHeader title="Histórico de decisões" sub="Quem decidiu, quando e sobre qual versão" />
          {decisoes.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-zinc-500">Nenhuma decisão registrada ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-zinc-500">
                  <tr className="border-b border-zinc-100 dark:border-zinc-800">
                    <th className="px-5 py-2 font-medium">Quem</th>
                    <th className="px-5 py-2 font-medium">Conteúdo</th>
                    <th className="px-5 py-2 font-medium">Decisão</th>
                    <th className="px-5 py-2 font-medium">Versão</th>
                    <th className="px-5 py-2 font-medium">Quando</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {decisoes.map(({ d, titulo, cliente }) => (
                    <tr key={d.id}>
                      <td className="px-5 py-3">
                        {d.nome}
                        <span className="block text-xs text-zinc-500">{d.origem === "link" ? cliente : "Equipe"}</span>
                      </td>
                      <td className="px-5 py-3">
                        <Link href={`/conteudos/${d.conteudoId}`} className="hover:text-vinho">{titulo}</Link>
                        {d.comentario && d.origem === "link" && <span className="block text-xs text-zinc-500">“{d.comentario}”</span>}
                      </td>
                      <td className="px-5 py-3">
                        <Badge cor={d.decisao === "aprovado" ? "emerald" : d.decisao === "reprovado" ? "red" : "rose"}>
                          {d.decisao === "aprovado" ? "aprovou" : d.decisao === "reprovado" ? "reprovou" : "pediu alteração"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 tabular-nums">v{d.versao}</td>
                      <td className="px-5 py-3 text-zinc-500">{quando(d.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </ComWhats>
    </NovaVisita>
  );
}
