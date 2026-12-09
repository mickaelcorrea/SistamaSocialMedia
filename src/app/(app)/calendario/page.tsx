"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, GripVertical } from "lucide-react";
import { Button, Card, LinkButton, PageHeader, Select, StatusBadge, ClienteLogo } from "@/components/ui";
import { HOJE, STATUS, clientes, conteudos as base, getCliente, type Conteudo } from "@/lib/mock";
import {
  cn, COR_PONTO, DIAS_SEMANA, MESES_LONGOS, CANAL_LABEL, dataCurta, diaDaSemana, isoDe, parseData, somaDias, statusInfo,
} from "@/lib/utils";

type Vista = "mes" | "semana" | "lista";

export default function CalendarioPage() {
  const [posts, setPosts] = useState<Conteudo[]>(base);
  const [vista, setVista] = useState<Vista>("mes");
  const [ref, setRef] = useState({ a: 2026, m: 12 });
  const [semanaIni, setSemanaIni] = useState(somaDias(HOJE, -diaDaSemana(HOJE)));
  const [fCliente, setFCliente] = useState("todos");
  const [fCanal, setFCanal] = useState("todos");
  const [fStatus, setFStatus] = useState("todos");
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const visiveis = posts.filter(
    (p) =>
      (fCliente === "todos" || p.clienteId === fCliente) &&
      (fCanal === "todos" || p.canal === fCanal) &&
      (fStatus === "todos" || p.status === fStatus),
  );

  function mover(id: string, data: string) {
    const p = posts.find((x) => x.id === id);
    if (!p || p.data === data) return;
    // Regra da especificação: alterar algo aprovado gera nova versão e nova aprovação
    const exigeNova = ["aprovado", "agendado"].includes(p.status);
    setPosts((ps) =>
      ps.map((x) =>
        x.id === id ? { ...x, data, ...(exigeNova ? { status: "aguardando" as const, versao: x.versao + 1 } : {}) } : x,
      ),
    );
    setAviso(
      `“${p.titulo}” reagendado para ${dataCurta(data)}` +
        (exigeNova ? ". Como já estava aprovado, uma nova versão foi enviada para aprovação." : "."),
    );
    setTimeout(() => setAviso(null), 5000);
  }

  function navegar(delta: number) {
    if (vista === "semana") return setSemanaIni(somaDias(semanaIni, delta * 7));
    let m = ref.m + delta;
    let a = ref.a;
    if (m < 1) { m = 12; a--; }
    if (m > 12) { m = 1; a++; }
    setRef({ a, m });
  }

  // Grade do mês: começa no domingo anterior ao dia 1
  const primeiro = isoDe(ref.a, ref.m, 1);
  const inicioGrade = somaDias(primeiro, -diaDaSemana(primeiro));
  const dias = Array.from({ length: 42 }, (_, i) => somaDias(inicioGrade, i));
  const semanas = dias[35] && parseData(dias[35]).m !== ref.m ? 5 : 6;
  const diasMes = dias.slice(0, semanas * 7);
  const diasSemana = Array.from({ length: 7 }, (_, i) => somaDias(semanaIni, i));

  const titulo =
    vista === "semana"
      ? `${dataCurta(diasSemana[0])} – ${dataCurta(diasSemana[6])}`
      : `${MESES_LONGOS[ref.m - 1][0].toUpperCase()}${MESES_LONGOS[ref.m - 1].slice(1)} de ${ref.a}`;

  // Funções de render (não componentes) para não remontar o DOM durante o arrastar
  function chip(p: Conteudo, compacto?: boolean) {
    const cli = getCliente(p.clienteId)!;
    const st = statusInfo(p.status);
    return (
      <Link
        key={p.id}
        href={`/conteudos/${p.id}`}
        draggable
        onDragStart={(e) => {
          setArrastando(p.id);
          e.dataTransfer.setData("text/plain", p.id);
        }}
        onDragEnd={() => {
          setArrastando(null);
          setAlvo(null);
        }}
        className={cn(
          "group flex cursor-grab items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-1.5 py-1 text-[11px] shadow-sm hover:border-brand-300 active:cursor-grabbing dark:border-zinc-700 dark:bg-zinc-800",
          arrastando === p.id && "opacity-40",
        )}
        title={`${cli.empresa} · ${p.titulo} · ${st.label}`}
      >
        <span className={cn("h-2 w-2 shrink-0 rounded-full", COR_PONTO[st.cor])} />
        {!compacto && <span className="shrink-0 tabular-nums text-zinc-400">{p.hora}</span>}
        <span className="truncate">{p.titulo}</span>
      </Link>
    );
  }

  function celula(dia: string, alta?: boolean) {
    const doDia = visiveis.filter((p) => p.data === dia).sort((a, b) => a.hora.localeCompare(b.hora));
    const fora = vista === "mes" && parseData(dia).m !== ref.m;
    const hoje = dia === HOJE;
    return (
      <div
        key={dia}
        onDragOver={(e) => {
          e.preventDefault();
          setAlvo(dia);
        }}
        onDragLeave={() => setAlvo((a) => (a === dia ? null : a))}
        onDrop={(e) => {
          e.preventDefault();
          mover(e.dataTransfer.getData("text/plain"), dia);
          setAlvo(null);
        }}
        className={cn(
          "flex flex-col gap-1 border-b border-r border-zinc-100 p-1.5 transition dark:border-zinc-800",
          alta ? "min-h-80" : "min-h-28",
          fora && "bg-zinc-50/60 dark:bg-zinc-950/40",
          alvo === dia && "bg-brand-50 ring-2 ring-inset ring-brand-300 dark:bg-brand-900/30",
        )}
      >
        <span
          className={cn(
            "mb-0.5 grid h-6 w-6 place-items-center rounded-full text-xs",
            hoje
              ? "bg-brand-600 font-semibold text-white"
              : fora
                ? "text-zinc-300 dark:text-zinc-600"
                : "text-zinc-600 dark:text-zinc-300",
          )}
        >
          {parseData(dia).d}
        </span>
        {doDia.map((p) => chip(p, !alta))}
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Calendário editorial"
        sub="Arraste um conteúdo para outro dia para reagendar"
        actions={
          <LinkButton href="/conteudos/novo">
            <Plus size={16} /> Novo conteúdo
          </LinkButton>
        }
      />

      <Card className="mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => navegar(-1)} aria-label="Anterior"><ChevronLeft size={16} /></Button>
          <Button variant="ghost" size="sm" onClick={() => navegar(1)} aria-label="Próximo"><ChevronRight size={16} /></Button>
          <Button variant="secondary" size="sm" onClick={() => { setRef({ a: 2026, m: 12 }); setSemanaIni(somaDias(HOJE, -diaDaSemana(HOJE))); }}>Hoje</Button>
          <h2 className="ml-2 font-semibold">{titulo}</h2>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Select value={fCliente} onChange={(e) => setFCliente(e.target.value)}>
            <option value="todos">Todos os clientes</option>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.empresa}</option>)}
          </Select>
          <Select value={fCanal} onChange={(e) => setFCanal(e.target.value)}>
            <option value="todos">Todas as redes</option>
            {Object.entries(CANAL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <Select value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
            <option value="todos">Todos os status</option>
            {STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </Select>
          <div className="flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-700">
            {(["mes", "semana", "lista"] as Vista[]).map((v) => (
              <button
                key={v}
                onClick={() => setVista(v)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium capitalize",
                  vista === v ? "bg-brand-600 text-white" : "text-zinc-600 dark:text-zinc-300",
                )}
              >
                {v === "mes" ? "Mês" : v}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {aviso && (
        <div className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
          {aviso}
        </div>
      )}

      {vista !== "lista" ? (
        <Card className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 border-b border-zinc-200 text-center text-xs font-medium text-zinc-500 dark:border-zinc-800">
              {(vista === "semana" ? diasSemana : DIAS_SEMANA).map((d, i) => (
                <div key={d} className="py-2">
                  {vista === "semana" ? `${DIAS_SEMANA[i]} ${parseData(d).d}` : d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 border-l border-zinc-100 dark:border-zinc-800">
              {(vista === "mes" ? diasMes : diasSemana).map((d) => celula(d, vista === "semana"))}
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {visiveis
              .filter((p) => p.data.startsWith(isoDe(ref.a, ref.m, 1).slice(0, 7)))
              .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))
              .map((p) => {
                const cli = getCliente(p.clienteId)!;
                return (
                  <li key={p.id}>
                    <Link href={`/conteudos/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                      <GripVertical size={14} className="text-zinc-300" />
                      <span className="w-24 text-sm tabular-nums text-zinc-500">
                        {dataCurta(p.data)} · {p.hora}
                      </span>
                      <ClienteLogo nome={cli.empresa} cor={cli.cor} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.titulo}</p>
                        <p className="text-xs text-zinc-500">
                          {cli.empresa} · {p.formato} · {CANAL_LABEL[p.canal]} · {p.pilar}
                        </p>
                      </div>
                      <StatusBadge status={p.status} />
                    </Link>
                  </li>
                );
              })}
          </ul>
        </Card>
      )}

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-500">
        {STATUS.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full", COR_PONTO[s.cor])} /> {s.label}
          </span>
        ))}
      </div>
    </>
  );
}
