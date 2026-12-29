"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { Badge, Button, Card, Empty, Input, Select } from "@/components/ui";
import { excluirLancamentoAction, lancarMensalidadesAction, marcarPagamentoAction, salvarLancamentoAction } from "@/app/(app)/financeiro/actions";
import { CATEGORIAS, lerValor, situacao, type LancamentoVista, type Situacao, type Tipo } from "@/lib/financeiro";
import { usePronto } from "@/lib/formulario";
import { brlCentavos, cn, dataCurta } from "@/lib/utils";

type Opcao = { id: string; nome: string };

const SITUACAO: Record<Situacao, { label: string; cor: string }> = {
  pago: { label: "Pago", cor: "emerald" },
  pendente: { label: "Pendente", cor: "amber" },
  atrasado: { label: "Atrasado", cor: "rose" },
};

export function MensalidadesPendentes({ mes, nomeMes, total, clientes }: { mes: string; nomeMes: string; total: string; clientes: string[] }) {
  const pronto = usePronto();
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();
  return (
    <Card className="mt-4 flex flex-wrap items-center gap-3 p-4">
      <div className="min-w-0 flex-1 basis-60 text-sm">
        <p className="font-medium">
          {clientes.length === 1 ? "1 mensalidade ainda não lançada" : `${clientes.length} mensalidades ainda não lançadas`} em {nomeMes} ({total})
        </p>
        <p className="mt-0.5 text-xs text-zinc-500">{clientes.slice(0, 5).join(", ")}{clientes.length > 5 && ` e mais ${clientes.length - 5}`}</p>
        {erro && <p role="alert" className="mt-1 text-sm text-rose-600">{erro}</p>}
      </div>
      <Button type="button" disabled={enviando || !pronto} onClick={() => iniciar(async () => setErro((await lancarMensalidadesAction(mes)).erro))}>
        <Plus size={16} /> {enviando ? "Lançando…" : "Lançar mensalidades"}
      </Button>
    </Card>
  );
}

export function NovoLancamento({ clientes, vencimento }: { clientes: Opcao[]; vencimento: string }) {
  const [tipo, setTipo] = useState<Tipo | null>(null);
  const [aviso, setAviso] = useState(false);
  if (!tipo) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => { setTipo("receita"); setAviso(false); }}><Plus size={16} /> Receita</Button>
        <Button type="button" variant="secondary" onClick={() => { setTipo("despesa"); setAviso(false); }}><Plus size={16} /> Despesa</Button>
        {aviso && <span role="status" className="text-sm text-emerald-700 dark:text-emerald-300">Lançamento salvo.</span>}
      </div>
    );
  }
  return (
    <Card className="p-4">
      <h3 className="mb-3 text-sm font-semibold">{tipo === "receita" ? "Nova receita" : "Nova despesa"}</h3>
      <Formulario tipo={tipo} clientes={clientes} vencimento={vencimento} aoFechar={(salvou) => { setTipo(null); setAviso(salvou); }} />
    </Card>
  );
}

function Formulario({ tipo, clientes, vencimento, atual, aoFechar }: {
  tipo: Tipo; clientes: Opcao[]; vencimento: string; atual?: LancamentoVista; aoFechar: (salvou: boolean) => void;
}) {
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();
  const [permuta, setPermuta] = useState(atual?.permuta ?? false);

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    iniciar(async () => {
      const r = await salvarLancamentoAction(atual?.id ?? null, {
        tipo, descricao: v("descricao"), categoria: v("categoria"), valor: lerValor(v("valor")), vencimento: v("vencimento"),
        pagoEm: v("pagoEm"), clienteId: v("clienteId"), repetir: Number(v("repetir")) || 1,
        permuta, permutaDescricao: v("permutaDescricao"),
      });
      setErro(r.erro);
      if (!r.erro) aoFechar(true);
    });
  }

  const campo = "block text-xs font-medium text-zinc-600 dark:text-zinc-400 [&>*]:mt-1.5 [&>*]:font-normal";
  return (
    <form onSubmit={salvar}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={cn(campo, "sm:col-span-2")}>Descrição<Input name="descricao" required minLength={2} maxLength={160} defaultValue={atual?.descricao} placeholder={tipo === "receita" ? "Ex.: Ensaio fotográfico" : "Ex.: Assinatura do Canva"} /></label>
        <label className="flex items-start gap-2 rounded-lg border border-zinc-200 px-3 py-2.5 text-sm sm:col-span-2 dark:border-zinc-700">
          <input type="checkbox" checked={permuta} onChange={(e) => setPermuta(e.target.checked)} className="mt-0.5 h-4 w-4 accent-vinho" />
          <span>
            Permuta de serviço
            <span className="block text-xs text-zinc-500">
              {tipo === "receita" ? "O cliente paga com um serviço ou produto, não com dinheiro." : "Você paga com o seu serviço, não com dinheiro."} Fica fora dos totais em dinheiro.
            </span>
          </span>
        </label>
        {permuta && (
          <label className={cn(campo, "sm:col-span-2")}>O que é trocado
            <Input name="permutaDescricao" maxLength={300} defaultValue={atual?.permutaDescricao} placeholder={tipo === "receita" ? "Ex.: 1 jantar para 2 por mês" : "Ex.: fotos em troca do aluguel do estúdio"} />
          </label>
        )}
        <label className={campo}>{permuta ? "Valor equivalente (R$)" : "Valor (R$)"}<Input name="valor" required inputMode="decimal" placeholder="250,00" defaultValue={atual ? (atual.valorCentavos / 100).toFixed(2).replace(".", ",") : ""} /></label>
        <label className={campo}>Vencimento<Input name="vencimento" type="date" required defaultValue={atual?.vencimento ?? vencimento} /></label>
        <label className={campo}>Categoria
          <Select name="categoria" defaultValue={atual?.categoria ?? CATEGORIAS[tipo][tipo === "receita" ? 1 : 0]} className="w-full">
            {CATEGORIAS[tipo].map((c) => <option key={c}>{c}</option>)}
          </Select>
        </label>
        <label className={campo}>Cliente (opcional)
          <Select name="clienteId" defaultValue={atual?.clienteId ?? ""} className="w-full">
            <option value="">Sem cliente</option>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </Select>
        </label>
        <label className={campo}>{permuta ? "Realizado em" : tipo === "receita" ? "Recebido em" : "Pago em"} (deixe vazio se ainda não foi)<Input name="pagoEm" type="date" defaultValue={atual?.pagoEm ?? ""} /></label>
        {!atual && (
          <label className={campo}>Repetir
            <Select name="repetir" defaultValue="1" className="w-full">
              <option value="1">Não repetir</option>
              {[2, 3, 6, 12, 24].map((n) => <option key={n} value={n}>Todo mês, por {n} meses</option>)}
            </Select>
          </label>
        )}
      </div>
      {erro && <p role="alert" className="mt-3 text-sm text-rose-600">{erro}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => aoFechar(false)}>Cancelar</Button>
        <Button type="submit" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</Button>
      </div>
    </form>
  );
}

export function Lancamentos({ lista, clientes, hoje, comFiltro = false }: { lista: LancamentoVista[]; clientes: Opcao[]; hoje: string; comFiltro?: boolean }) {
  const [filtro, setFiltro] = useState<Tipo | "permuta" | "">("");
  const vis = lista.filter((l) => !filtro || (filtro === "permuta" ? l.permuta : l.tipo === filtro));
  return (
    <>
      {comFiltro && lista.length > 0 && (
        <div className="flex gap-1 px-5 pt-4 text-xs">
          {([["", "Todos"], ["receita", "Receitas"], ["despesa", "Despesas"], ["permuta", "Permutas"]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(id)} className={cn("rounded-md px-3 py-1.5", filtro === id ? "bg-brand-600 text-white" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800")}>
              {label}
            </button>
          ))}
        </div>
      )}
      {vis.length === 0 ? <Empty>Nenhum lançamento.</Empty> : (
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {vis.map((l) => <Linha key={l.id} l={l} clientes={clientes} hoje={hoje} />)}
        </ul>
      )}
    </>
  );
}

function Linha({ l, clientes, hoje }: { l: LancamentoVista; clientes: Opcao[]; hoje: string }) {
  const [modo, setModo] = useState<"ver" | "editar" | "excluir">("ver");
  const [erro, setErro] = useState<string>();
  const [pendente, iniciar] = useTransition();
  const s = situacao(l, hoje);
  const rodar = (acao: () => Promise<{ erro?: string }>) => iniciar(async () => setErro((await acao()).erro));

  if (modo === "editar") {
    return <li className="p-5"><Formulario tipo={l.tipo} clientes={clientes} vencimento={l.vencimento} atual={l} aoFechar={() => setModo("ver")} /></li>;
  }
  const icone = "rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800";
  return (
    <li className="px-5 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-sm font-medium">{l.descricao}</p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {[l.clienteNome, l.categoria, l.pagoEm ? `${l.permuta ? "realizado" : "pago"} em ${dataCurta(l.pagoEm)}` : `vence ${dataCurta(l.vencimento)}`].filter(Boolean).join(" · ")}
          </p>
          {l.permuta && l.permutaDescricao && <p className="mt-0.5 break-words text-xs text-vinho dark:text-areia">Permuta: {l.permutaDescricao}</p>}
        </div>
        <p
          className={cn("whitespace-nowrap text-sm font-medium tabular-nums", l.permuta ? "text-zinc-500" : l.tipo === "despesa" ? "text-rose-600" : "text-emerald-600")}
          title={l.permuta ? "Valor equivalente da permuta, fora dos totais em dinheiro" : undefined}
        >
          {l.permuta ? "≈" : l.tipo === "despesa" ? "−" : "+"} {brlCentavos(l.valorCentavos)}
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {l.permuta ? (
          <>
            <Badge cor="brand">Permuta</Badge>
            <Badge cor={s === "pago" ? "emerald" : s === "atrasado" ? "rose" : "amber"}>{s === "pago" ? "Realizada" : s === "atrasado" ? "Atrasada" : "Pendente"}</Badge>
          </>
        ) : (
          <Badge cor={SITUACAO[s].cor}>{SITUACAO[s].label}</Badge>
        )}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
          {modo === "excluir" ? (
            <>
              <Button type="button" size="sm" variant="ghost" onClick={() => setModo("ver")}>Cancelar</Button>
              <Button type="button" size="sm" variant="danger" disabled={pendente} onClick={() => rodar(() => excluirLancamentoAction(l.id, false))}>{l.emSerie ? "Excluir só este" : "Excluir"}</Button>
              {l.emSerie && <Button type="button" size="sm" variant="danger" disabled={pendente} onClick={() => rodar(() => excluirLancamentoAction(l.id, true))}>Este e os próximos</Button>}
            </>
          ) : (
            <>
              <Button type="button" size="sm" variant={l.pagoEm ? "ghost" : "secondary"} disabled={pendente} onClick={() => rodar(() => marcarPagamentoAction(l.id, !l.pagoEm))}>
                {l.pagoEm ? <><Undo2 size={13} /> Desfazer</> : <><Check size={13} /> {l.permuta ? "Marcar realizada" : l.tipo === "receita" ? "Marcar recebido" : "Marcar pago"}</>}
              </Button>
              <button type="button" onClick={() => setModo("editar")} aria-label={`Editar ${l.descricao}`} className={icone}><Pencil size={14} /></button>
              <button type="button" onClick={() => setModo("excluir")} aria-label={`Excluir ${l.descricao}`} className={icone}><Trash2 size={14} /></button>
            </>
          )}
        </div>
      </div>
      {erro && <p role="alert" className="mt-1 text-xs text-rose-600">{erro}</p>}
    </li>
  );
}
