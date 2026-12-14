import Link from "next/link";
import { Badge, Card, CardHeader, ClienteLogo, PageHeader } from "@/components/ui";
import { GerenciarLinks } from "@/components/conteudos/links";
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
  const [aguardando, alteracao, links, decisoes, clientes] = await Promise.all([
    listarConteudos(ator, { status: "aguardando" }),
    listarConteudos(ator, { status: "alteracao" }),
    listarLinks(ator),
    listarDecisoes(ator, 30),
    listarClientes(ator),
  ]);
  const pendentes = [...aguardando, ...alteracao];
  const hoje = hojeSP();
  const comPendencia = new Set(aguardando.map((c) => c.clienteId));

  return (
    <>
      <PageHeader title="Aprovações" sub="O que está com os clientes, os links de aprovação e o histórico de decisões" />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Com o cliente ou voltando para ajustes" sub={`${aguardando.length} aguardando · ${alteracao.length} com alteração pedida`} />
          {pendentes.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-zinc-500">
              Nada pendente. Para mandar um conteúdo ao cliente, abra-o e clique em “Enviar para aprovação”.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {pendentes.map((p) => {
                const st = infoStatus(p.status);
                const dias = p.data ? diffDias(p.data, hoje) : null;
                return (
                  <li key={p.id}>
                    <Link href={`/conteudos/${p.id}`} className="flex flex-wrap items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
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
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <GerenciarLinks
          podeCriar={pode(ctx.papel, "link", "create")}
          podeRevogar={pode(ctx.papel, "link", "revoke")}
          clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa, pendentes: comPendencia.has(c.id) }))}
          links={links.map(({ l, cliente }) => ({ id: l.id, token: l.token, cliente, expira: l.expiraEm.toISOString().slice(0, 10) }))}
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
    </>
  );
}
