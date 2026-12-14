import type { ReactNode } from "react";
import { totais, type DocumentoProposta, type ItemProposta } from "@/lib/proposta";
import { brlCentavos, dataLonga } from "@/lib/utils";

// A folha da proposta: igual na tela da agência, na página do cliente e no PDF.
// Sempre clara, mesmo no tema escuro, porque é o que vai ser impresso.
export function Documento({ d }: { d: DocumentoProposta }) {
  const t = totais(d.itens);
  const mensais = d.itens.filter((i) => i.mensal);
  const unicos = d.itens.filter((i) => !i.mensal);
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-800 shadow-sm sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="border-b-2 border-vinho pb-5">
        <p className="text-sm font-semibold text-vinho">{d.agencia}</p>
        <h1 className="mt-3 break-words text-2xl font-semibold tracking-tight text-zinc-900">{d.titulo}</h1>
        <p className="mt-2 text-sm text-zinc-600">Proposta para <strong>{d.empresa}</strong>{d.contato && `, aos cuidados de ${d.contato}`}</p>
        <p className="text-sm text-zinc-600">Válida até {dataLonga(d.validade)}</p>
      </header>
      {d.descricao && <Secao titulo="Sobre o trabalho"><p className="whitespace-pre-line break-words text-sm leading-relaxed">{d.descricao}</p></Secao>}
      {mensais.length > 0 && <Secao titulo="Serviços mensais"><Itens itens={mensais} rotulo="Total por mês" total={t.mensal} /></Secao>}
      {unicos.length > 0 && <Secao titulo="Serviços únicos"><Itens itens={unicos} rotulo="Total, pago uma vez" total={t.unico} /></Secao>}
      {d.condicoes && <Secao titulo="Condições"><p className="whitespace-pre-line break-words text-sm leading-relaxed">{d.condicoes}</p></Secao>}
    </article>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section className="mt-6"><h2 className="mb-2 text-sm font-semibold text-vinho">{titulo}</h2>{children}</section>;
}

function Itens({ itens, rotulo, total }: { itens: ItemProposta[]; rotulo: string; total: number }) {
  return (
    <ul className="divide-y divide-zinc-200 text-sm">
      {itens.map((i, n) => (
        <li key={n} className="flex justify-between gap-4 py-2 print:break-inside-avoid">
          <span className="min-w-0 break-words">{i.nome}{i.qtd > 1 && <span className="text-zinc-500"> ({i.qtd} x {brlCentavos(i.precoCentavos)})</span>}</span>
          <span className="whitespace-nowrap tabular-nums">{i.precoCentavos ? brlCentavos(i.precoCentavos * i.qtd) : "Incluso"}</span>
        </li>
      ))}
      <li className="flex justify-between gap-4 py-2 font-semibold text-zinc-900"><span>{rotulo}</span><span className="whitespace-nowrap tabular-nums">{brlCentavos(total)}</span></li>
    </ul>
  );
}
