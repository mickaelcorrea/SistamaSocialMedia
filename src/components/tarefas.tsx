"use client";

import { useOptimistic, useState, useTransition, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Avatar, Badge, Button, Card, Input, Select, Textarea } from "@/components/ui";
import { excluirTarefaAction, moverTarefaAction, salvarTarefaAction } from "@/app/(app)/tarefas/actions";
import type { Prioridade, StatusTarefa } from "@/db/schema";
import { usePronto } from "@/lib/formulario";
import { cn, dataCurta, diffDias } from "@/lib/utils";

export type TarefaVista = {
  id: string; titulo: string; detalhes: string; clienteId: string | null; clienteNome: string | null;
  responsavelId: string | null; prazo: string | null; prioridade: Prioridade; status: StatusTarefa;
};
type Opcao = { id: string; nome: string };
type Contexto = { clientes: Opcao[]; membros: Opcao[]; eu: string; hoje: string; clienteFixo?: string };

const COLUNAS: { id: StatusTarefa; label: string }[] = [
  { id: "a_fazer", label: "A fazer" },
  { id: "fazendo", label: "Fazendo" },
  { id: "feito", label: "Feito" },
];
const PRIO: Record<Prioridade, { label: string; cor: string }> = {
  alta: { label: "Alta", cor: "rose" },
  media: { label: "Média", cor: "amber" },
  baixa: { label: "Baixa", cor: "zinc" },
};
const iniciais = (nome: string) => nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

/** Quadro completo da tela Tarefas, ou a lista enxuta na página do cliente (com clienteFixo) */
export function Tarefas({ tarefas, ...ctx }: Contexto & { tarefas: TarefaVista[] }) {
  const [lista, mudar] = useOptimistic(tarefas, (atual, m: { id: string; status: StatusTarefa }) =>
    atual.map((t) => (t.id === m.id ? { ...t, status: m.status } : t)),
  );
  const [resp, setResp] = useState("");
  const [cli, setCli] = useState("");
  const [erro, setErro] = useState<string>();
  const [, iniciar] = useTransition();

  const vis = lista.filter((t) => (!resp || t.responsavelId === resp) && (!cli || (cli === "interno" ? !t.clienteId : t.clienteId === cli)));

  function mover(id: string, status: StatusTarefa) {
    if (!lista.some((t) => t.id === id && t.status !== status)) return;
    iniciar(async () => {
      mudar({ id, status });
      setErro((await moverTarefaAction(id, status)).erro);
    });
  }

  const aviso = erro && (
    <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{erro}</p>
  );

  if (ctx.clienteFixo) {
    return (
      <div className="p-5">
        {aviso}
        <FormTarefa ctx={ctx} />
        <ul className="mt-4 space-y-2">
          {vis.length === 0 && <li className="text-sm text-zinc-500">Nenhuma tarefa para este cliente.</li>}
          {[...vis].sort((a, b) => Number(a.status === "feito") - Number(b.status === "feito")).map((t) => (
            <li key={t.id}><Cartao tarefa={t} ctx={ctx} mover={mover} /></li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <>
      {aviso}
      <Card className="mb-6 p-4"><FormTarefa ctx={ctx} /></Card>
      <div className="mb-4 flex flex-wrap gap-3">
        <Select aria-label="Filtrar por responsável" value={resp} onChange={(e) => setResp(e.target.value)}>
          <option value="">Toda a equipe</option>
          {ctx.membros.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
        </Select>
        <Select aria-label="Filtrar por cliente" value={cli} onChange={(e) => setCli(e.target.value)}>
          <option value="">Todos os clientes</option>
          <option value="interno">Sem cliente</option>
          {ctx.clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </Select>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {COLUNAS.map((col) => {
          const itens = vis.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => mover(e.dataTransfer.getData("text/plain"), col.id)}
              className="rounded-xl bg-zinc-100/70 p-2 dark:bg-zinc-900/60"
            >
              <p className="flex justify-between px-2 py-2 text-sm font-medium">
                {col.label} <span className="text-zinc-400">{itens.length}</span>
              </p>
              <div className="flex min-h-16 flex-col gap-2">
                {itens.map((t) => <Cartao key={t.id} tarefa={t} ctx={ctx} mover={mover} arrastar />)}
              </div>
              {col.id === "feito" && itens.length > 0 && <p className="px-2 pt-2 text-[11px] text-zinc-400">Feitas nos últimos 30 dias</p>}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Cartao({ tarefa: t, ctx, mover, arrastar = false }: { tarefa: TarefaVista; ctx: Contexto; mover: (id: string, s: StatusTarefa) => void; arrastar?: boolean }) {
  const [editando, setEditando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [erro, setErro] = useState<string>();
  const [excluindo, iniciar] = useTransition();
  const dias = t.prazo ? diffDias(t.prazo, ctx.hoje) : null;
  const feito = t.status === "feito";
  const membro = ctx.membros.find((m) => m.id === t.responsavelId);

  if (editando) return <Card className="p-3"><FormTarefa ctx={ctx} tarefa={t} aoFechar={() => setEditando(false)} /></Card>;

  return (
    <Card draggable={arrastar} onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)} className={cn("p-3", arrastar && "lg:cursor-grab")}>
      <div className="flex items-start gap-2">
        <label className="flex min-w-0 flex-1 items-start gap-2">
          <input type="checkbox" checked={feito} onChange={() => mover(t.id, feito ? "a_fazer" : "feito")} className="mt-0.5 h-4 w-4 shrink-0 accent-vinho" />
          <span className={cn("min-w-0 break-words text-sm", feito && "text-zinc-400 line-through")}>{t.titulo}</span>
        </label>
        <button type="button" onClick={() => setEditando(true)} aria-label={`Editar ${t.titulo}`} className="p-1 text-zinc-400 hover:text-vinho"><Pencil size={14} /></button>
        {confirmar ? (
          <button
            type="button"
            disabled={excluindo}
            onClick={() => iniciar(async () => setErro((await excluirTarefaAction(t.id)).erro))}
            className="py-0.5 text-xs font-medium text-rose-600"
          >
            {excluindo ? "Excluindo…" : "Excluir?"}
          </button>
        ) : (
          <button type="button" onClick={() => setConfirmar(true)} aria-label={`Excluir ${t.titulo}`} className="p-1 text-zinc-400 hover:text-rose-600"><Trash2 size={14} /></button>
        )}
      </div>
      {t.detalhes && <p className="mt-1 whitespace-pre-line break-words pl-6 text-xs text-zinc-500">{t.detalhes}</p>}
      {erro && <p role="alert" className="mt-1 text-xs text-rose-600">{erro}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <Badge cor={PRIO[t.prioridade].cor}>{PRIO[t.prioridade].label}</Badge>
        {!ctx.clienteFixo && <span className="max-w-32 truncate text-zinc-500">{t.clienteNome ?? "Interno"}</span>}
        {t.prazo && (
          <span className={cn("whitespace-nowrap", !feito && dias! < 0 ? "font-medium text-rose-600" : "text-zinc-500")}>
            {dias === 0 ? "Hoje" : dataCurta(t.prazo)}{!feito && dias! < 0 && " · atrasada"}
          </span>
        )}
        {/* No celular não dá para arrastar, então a etapa também muda por aqui */}
        <Select aria-label={`Etapa de ${t.titulo}`} value={t.status} onChange={(e) => mover(t.id, e.target.value as StatusTarefa)} className="ml-auto h-7 text-xs">
          {COLUNAS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </Select>
        {membro && <span title={membro.nome}><Avatar iniciais={iniciais(membro.nome)} cor="bg-vinho" size="sm" /></span>}
      </div>
    </Card>
  );
}

function FormTarefa({ ctx, tarefa, aoFechar }: { ctx: Contexto; tarefa?: TarefaVista; aoFechar?: () => void }) {
  const pronto = usePronto();
  const [erro, setErro] = useState<string>();
  const [aberto, setAberto] = useState(!!tarefa);
  const [salvando, iniciar] = useTransition();

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const v = (k: string) => String(f.get(k) ?? "");
    iniciar(async () => {
      const r = await salvarTarefaAction(tarefa?.id ?? null, {
        titulo: v("titulo"), detalhes: v("detalhes"), clienteId: ctx.clienteFixo ?? v("clienteId"), responsavelId: v("responsavelId"),
        prazo: v("prazo"), prioridade: (v("prioridade") || "media") as Prioridade,
      });
      setErro(r.erro);
      if (r.erro) return;
      if (aoFechar) return aoFechar();
      // Mantém cliente, responsável e prioridade para cadastrar várias seguidas
      for (const campo of ["titulo", "detalhes", "prazo"]) (form.elements.namedItem(campo) as HTMLInputElement).value = "";
      (form.elements.namedItem("titulo") as HTMLInputElement).focus();
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input name="titulo" required minLength={2} maxLength={200} defaultValue={tarefa?.titulo} onFocus={() => setAberto(true)} placeholder="O que precisa ser feito?" aria-label="Tarefa" />
        {!tarefa && <Button type="submit" disabled={salvando || !pronto}><Plus size={16} /> {salvando ? "Salvando…" : "Adicionar"}</Button>}
      </div>
      <div className={cn("space-y-3", !aberto && "hidden")}>
        <div className={cn("grid gap-3 sm:grid-cols-2", !tarefa && !ctx.clienteFixo && "lg:grid-cols-4")}>
          {!ctx.clienteFixo && (
            <Select name="clienteId" aria-label="Cliente" defaultValue={tarefa?.clienteId ?? ""} className="w-full">
              <option value="">Sem cliente</option>
              {ctx.clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </Select>
          )}
          <Select name="responsavelId" aria-label="Responsável" defaultValue={tarefa ? tarefa.responsavelId ?? "" : ctx.eu} className="w-full">
            <option value="">Sem responsável</option>
            {ctx.membros.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </Select>
          <Select name="prioridade" aria-label="Prioridade" defaultValue={tarefa?.prioridade ?? "media"} className="w-full">
            {(["alta", "media", "baixa"] as const).map((p) => <option key={p} value={p}>Prioridade {PRIO[p].label.toLowerCase()}</option>)}
          </Select>
          <label className="flex items-center gap-2 text-xs text-zinc-500">
            Prazo <Input name="prazo" type="date" defaultValue={tarefa?.prazo ?? ""} />
          </label>
        </div>
        <Textarea name="detalhes" rows={2} maxLength={2000} defaultValue={tarefa?.detalhes} placeholder="Detalhes (opcional)" aria-label="Detalhes" />
      </div>
      {erro && <p role="alert" className="text-sm text-rose-600">{erro}</p>}
      {tarefa && (
        <div className="flex justify-end gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" size="sm" disabled={salvando || !pronto}>{salvando ? "Salvando…" : "Salvar"}</Button>
        </div>
      )}
    </form>
  );
}
