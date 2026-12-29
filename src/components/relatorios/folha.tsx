import type { ReactNode } from "react";
import { LineChart } from "@/components/charts";
import { NOME_CANAL } from "@/lib/conteudo-ui";
import { divisaoVisualizacoes, engajamento, nomeDoMes, NUMEROS, variacao, type Relatorio } from "@/lib/relatorio";
import { cn, dataCurta } from "@/lib/utils";

const n = (v: number) => v.toLocaleString("pt-BR");
const plural = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

// A folha do relatório: igual na tela da agência, na página do cliente e no PDF. Sempre clara.
export function FolhaRelatorio({ r }: { r: Relatorio }) {
  const cartoes: { label: string; valor: string; v: number | null }[] = NUMEROS.flatMap(({ id, label }) =>
    r.atual[id] === null ? [] : [{ label, valor: n(r.atual[id]), v: variacao(r.atual[id], r.anterior?.[id] ?? null) }]);
  const taxa = engajamento(r.atual);
  if (taxa !== null) cartoes.splice(3, 0, { label: "Taxa de engajamento", valor: `${n(taxa)}%`, v: variacao(taxa, r.anterior && engajamento(r.anterior)) });
  const formatos = [...r.publicados.reduce((m, p) => m.set(p.formato, (m.get(p.formato) ?? 0) + 1), new Map<string, number>())];
  const divisao = divisaoVisualizacoes(r.atual);
  const comGrafico = r.historico.length > 1 && r.historico.some((h) => h.seguidores > 0);

  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-800 shadow-sm sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="border-b-2 border-vinho pb-5">
        <p className="text-sm font-semibold text-vinho">{r.agencia}</p>
        <h1 className="mt-3 break-words text-2xl font-semibold tracking-tight text-zinc-900">Relatório de {nomeDoMes(r.mes)}</h1>
        <p className="mt-2 text-sm text-zinc-600">{r.empresa}</p>
      </header>

      {cartoes.length > 0 && (
        <Secao titulo="Resultados">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3">
            {cartoes.map((c) => (
              <div key={c.label} className="rounded-lg border border-zinc-200 p-4 print:break-inside-avoid">
                <dt className="text-xs text-zinc-500">{c.label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-zinc-900">{c.valor}</dd>
                {c.v !== null && (
                  <dd className={cn("mt-1 text-xs", c.v > 0 ? "text-emerald-700" : c.v < 0 ? "text-rose-700" : "text-zinc-500")}>
                    {c.v > 0 && "+"}{n(c.v)}% em relação ao mês anterior
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </Secao>
      )}
      {divisao && (
        <Secao titulo="De onde vieram as visualizações">
          <div className="flex h-3 overflow-hidden rounded-full bg-zinc-100 print:break-inside-avoid" role="img" aria-label={`${n(divisao.seguidores)}% de seguidores e ${n(divisao.naoSeguidores)}% de não seguidores`}>
            <div className="bg-vinho" style={{ width: `${divisao.seguidores}%` }} />
            <div className="bg-areia" style={{ width: `${divisao.naoSeguidores}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-vinho" /> Seguidores: <strong>{n(divisao.seguidores)}%</strong></span>
            <span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-areia" /> Não seguidores: <strong>{n(divisao.naoSeguidores)}%</strong></span>
          </div>
          <p className="mt-1 text-xs text-zinc-500">{n(divisao.total)} visualizações no mês. Quanto mais de não seguidores, mais o perfil está chegando em gente nova.</p>
        </Secao>
      )}
      {comGrafico && (
        <Secao titulo="Seguidores">
          <LineChart valores={r.historico.map((h) => h.seguidores)} labels={r.historico.map((h) => dataCurta(`${h.mes}-01`).split(" ")[1])} />
          <p className="mt-2 text-xs text-zinc-500">De {n(r.historico[0].seguidores)} para {n(r.historico[r.historico.length - 1].seguidores)} no período.</p>
        </Secao>
      )}
      <Secao titulo="Conteúdos publicados">
        {r.publicados.length === 0 ? <p className="text-sm text-zinc-500">Nenhum conteúdo marcado como publicado neste mês.</p> : (
          <>
            <p className="text-sm">{plural(r.publicados.length, "publicação", "publicações")} ({formatos.map(([f, q]) => `${q} ${f}`).join(", ")})</p>
            <ul className="mt-2 divide-y divide-zinc-200 text-sm">
              {r.publicados.map((p, i) => (
                <li key={i} className="flex gap-4 py-2 print:break-inside-avoid">
                  <span className="w-14 shrink-0 text-zinc-500">{dataCurta(p.data)}</span>
                  <span className="min-w-0 flex-1 break-words">{p.titulo}</span>
                  <span className="text-right text-xs text-zinc-500">{p.formato} · {NOME_CANAL[p.canal] ?? p.canal}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Secao>
      {r.analise && <Secao titulo="Análise do mês"><p className="whitespace-pre-line break-words text-sm leading-relaxed">{r.analise}</p></Secao>}
    </article>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section className="mt-6"><h2 className="mb-2 text-sm font-semibold text-vinho">{titulo}</h2>{children}</section>;
}
