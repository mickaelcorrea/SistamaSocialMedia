"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Plus, Trash2 } from "lucide-react";
import { salvarPropostaAction } from "@/app/(app)/propostas/actions";
import { Button, Card, CardHeader, Input, Select, Textarea } from "@/components/ui";
import { JanelaProposta } from "./janela";
import { lerValor } from "@/lib/financeiro";
import { usePronto } from "@/lib/formulario";
import { totais, type EnvioProposta, type ItemProposta } from "@/lib/proposta";
import { brlCentavos } from "@/lib/utils";

export type ServicoVista = { id: string; nome: string; precoCentavos: number; mensal: boolean };
export type ValoresProposta = {
  clienteId: string; empresa: string; contato: string; whatsapp: string; titulo: string; descricao: string; condicoes: string; validade: string;
  itens: ItemProposta[];
};
type Linha = { nome: string; preco: string; qtd: string; mensal: boolean; chave: number };

const VAZIA = { nome: "", preco: "", qtd: "1", mensal: true };
const paraLinha = (i: Omit<ItemProposta, "qtd"> & { qtd?: number }) => ({
  nome: i.nome, preco: (i.precoCentavos / 100).toFixed(2).replace(".", ","), qtd: String(i.qtd ?? 1), mensal: i.mensal,
});
const paraItem = (l: Linha): ItemProposta => ({
  nome: l.nome.trim(), precoCentavos: Math.round(lerValor(l.preco) * 100), qtd: Math.max(1, Math.floor(Number(l.qtd)) || 1), mensal: l.mensal,
});
const comChave = (l: Linha[], nova: Omit<Linha, "chave">): Linha[] => [...l, { ...nova, chave: Math.max(0, ...l.map((x) => x.chave)) + 1 }];

export function EditorProposta({ id, valores, clientes, servicos }: { id: string | null; valores: ValoresProposta; clientes: { id: string; nome: string }[]; servicos: ServicoVista[] }) {
  const router = useRouter();
  const pronto = usePronto();
  const [clienteId, setClienteId] = useState(valores.clienteId);
  const [linhas, setLinhas] = useState<Linha[]>(() => (valores.itens.length ? valores.itens.map(paraLinha) : [VAZIA]).map((l, chave) => ({ ...l, chave })));
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState(false);
  const [feito, setFeito] = useState<{ id: string; envio: EnvioProposta }>();
  const [salvando, iniciar] = useTransition();
  const t = totais(linhas.map(paraItem));
  const mudar = (chave: number, m: Partial<Linha>) => setLinhas((l) => l.map((x) => (x.chave === chave ? { ...x, ...m } : x)));

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const enviar = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "enviar";
    const v = (k: string) => String(f.get(k) ?? "");
    setAviso(false);
    iniciar(async () => {
      const r = await salvarPropostaAction(id, {
        clienteId, empresa: v("empresa"), contato: v("contato"), whatsapp: v("whatsapp"), titulo: v("titulo"), descricao: v("descricao"),
        condicoes: v("condicoes"), validade: v("validade"), itens: linhas.filter((l) => l.nome.trim() || l.preco).map(paraItem),
      }, enviar);
      setErro(r.erro);
      if (r.id && r.envio) setFeito({ id: r.id, envio: r.envio });
      // Se salvou mas o envio falhou, vai para a proposta criada, para não duplicar ao tentar de novo
      else if (r.id && !id) router.push(`/propostas/${r.id}`);
      else if (!r.erro) setAviso(true);
    });
  }

  const campo = "block text-xs font-medium text-zinc-600 dark:text-zinc-400 [&>*]:mt-1.5 [&>*]:font-normal";
  return (
    <form onSubmit={salvar} className="space-y-6">
      <Card>
        <CardHeader title="Para quem é" />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className={campo}>Cliente
            <Select value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="w-full">
              <option value="">Ainda não é cliente</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </Select>
          </label>
          {!clienteId && (
            <>
              <label className={campo}>Empresa<Input name="empresa" required minLength={2} maxLength={120} defaultValue={valores.empresa} /></label>
              <label className={campo}>Nome do contato<Input name="contato" maxLength={120} defaultValue={valores.contato} /></label>
              <label className={campo}>WhatsApp<Input name="whatsapp" type="tel" maxLength={30} defaultValue={valores.whatsapp} placeholder="(48) 99999-0000" /></label>
            </>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Serviços e valores" sub="Serviço com valor zero aparece como incluso" />
        <div className="p-5">
          {servicos.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {servicos.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setLinhas((l) => comChave(l.filter((x) => x.nome.trim() || x.preco), paraLinha(s)))}
                  className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs hover:border-brand-300 dark:border-zinc-700"
                >
                  + {s.nome}
                </button>
              ))}
            </div>
          )}
          <ul className="space-y-3">
            {linhas.map((l, n) => (
              <li key={l.chave} className="grid grid-cols-[1fr_4.5rem_auto] gap-2 rounded-lg border border-zinc-200 p-3 sm:grid-cols-[1fr_4.5rem_7rem_7.5rem_auto] sm:border-0 sm:p-0 dark:border-zinc-700">
                <Input aria-label={`Serviço ${n + 1}`} value={l.nome} maxLength={160} onChange={(e) => mudar(l.chave, { nome: e.target.value })} placeholder="Ex.: 12 posts por mês" className="col-span-3 sm:col-span-1" />
                <Input aria-label={`Quantidade do serviço ${n + 1}`} type="number" min={1} max={999} value={l.qtd} onChange={(e) => mudar(l.chave, { qtd: e.target.value })} className="order-2 sm:order-none" />
                <Input aria-label={`Valor do serviço ${n + 1}, em reais`} inputMode="decimal" value={l.preco} onChange={(e) => mudar(l.chave, { preco: e.target.value })} placeholder="R$ 0,00" className="order-1 sm:order-none" />
                <Select aria-label={`Cobrança do serviço ${n + 1}`} value={l.mensal ? "m" : "u"} onChange={(e) => mudar(l.chave, { mensal: e.target.value === "m" })} className="order-4 col-span-3 w-full sm:order-none sm:col-span-1">
                  <option value="m">Por mês</option>
                  <option value="u">Uma vez</option>
                </Select>
                <button type="button" aria-label={`Remover serviço ${n + 1}`} onClick={() => setLinhas((x) => x.filter((y) => y.chave !== l.chave))} className="order-3 p-2 text-zinc-400 hover:text-rose-600 sm:order-none"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <Button type="button" size="sm" variant="secondary" onClick={() => setLinhas((l) => comChave(l, VAZIA))}><Plus size={14} /> Outro serviço</Button>
            <p className="text-sm font-semibold tabular-nums">{brlCentavos(t.mensal)} por mês{t.unico > 0 && ` + ${brlCentavos(t.unico)} uma vez`}</p>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Texto da proposta" />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className={campo}>Título<Input name="titulo" required minLength={2} maxLength={160} defaultValue={valores.titulo} /></label>
          <label className={campo}>Válida até<Input name="validade" type="date" required defaultValue={valores.validade} /></label>
          <label className={`${campo} sm:col-span-2`}>Sobre o trabalho (opcional)<Textarea name="descricao" rows={5} maxLength={5000} defaultValue={valores.descricao} placeholder="O que está incluído, prazos e como vocês trabalham" /></label>
          <label className={`${campo} sm:col-span-2`}>Condições (opcional)<Textarea name="condicoes" rows={3} maxLength={2000} defaultValue={valores.condicoes} /></label>
        </div>
      </Card>

      {erro && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{erro}</p>}
      {aviso && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">Rascunho salvo.</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="submit" value="salvar" variant="secondary" disabled={salvando || !pronto || !!feito}>{salvando ? "Salvando…" : "Salvar rascunho"}</Button>
        <Button type="submit" value="enviar" disabled={salvando || !pronto || !!feito}><MessageCircle size={16} /> Salvar e enviar</Button>
      </div>
      {feito && <JanelaProposta envio={feito.envio} aoFechar={() => { router.push(`/propostas/${feito.id}`); router.refresh(); }} />}
    </form>
  );
}
