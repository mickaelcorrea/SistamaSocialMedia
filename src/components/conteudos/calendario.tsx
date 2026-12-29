"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button, Card, ClienteLogo, Select } from "@/components/ui";
import { reagendarAction } from "@/app/(app)/conteudos/actions";
import { STATUS_INFO, NOME_CANAL, infoStatus, type ItemConteudo } from "@/lib/conteudo-ui";
import { cn, COR_PONTO, DIAS_SEMANA, MESES_LONGOS, dataCurta, diaDaSemana, isoDe, parseData, somaDias } from "@/lib/utils";

export type Vista = "mes" | "semana" | "lista";

type Props = {
  itens: ItemConteudo[];
  semData: ItemConteudo[];
  clientes: { id: string; nome: string }[];
  vista: Vista;
  mes: string; // AAAA-MM
  semana: string; // domingo AAAA-MM-DD
  hoje: string;
  filtros: { clienteId: string; canal: string; status: string };
  /** Calendário de um cliente só: sem o filtro de cliente e sem ?cliente= no endereço */
  clienteFixo?: boolean;
  podeEditar: boolean;
  podeCriar: boolean;
};

export function Calendario({ itens, semData, clientes, vista, mes, semana, hoje, filtros, podeEditar, podeCriar, clienteFixo }: Props) {
  const router = useRouter();
  const path = usePathname();
  // Reagenda na hora; se o servidor recusar, volta sozinho para o estado real
  const [estadoOtimista, reagendarOtimista] = useOptimistic(
    { itens, semData },
    (atual, m: { id: string; data: string }) => {
      const item = atual.itens.find((x) => x.id === m.id) ?? atual.semData.find((x) => x.id === m.id);
      if (!item) return atual;
      return { itens: [...atual.itens.filter((x) => x.id !== m.id), { ...item, data: m.data }], semData: atual.semData.filter((x) => x.id !== m.id) };
    },
  );
  const lista = estadoOtimista.itens;
  const semDataLista = estadoOtimista.semData;
  const [alvo, setAlvo] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [carregando, iniciar] = useTransition();


  function irPara(mudancas: Record<string, string>) {
    const q = new URLSearchParams();
    const atual = { vista, mes, semana, cliente: clienteFixo ? "" : filtros.clienteId, canal: filtros.canal, status: filtros.status, ...mudancas };
    for (const [k, v] of Object.entries(atual)) if (v && !(k === "vista" && v === "mes")) q.set(k, v);
    if ((atual.vista ?? "mes") !== "semana") q.delete("semana");
    if (atual.vista === "semana") q.delete("mes");
    iniciar(() => router.replace(q.size ? `${path}?${q}` : path, { scroll: false }));
  }

  function navegar(delta: number) {
    if (vista === "semana") return irPara({ semana: somaDias(semana, delta * 7) });
    const [a, m] = mes.split("-").map(Number);
    let nm = m + delta, na = a;
    if (nm < 1) { nm = 12; na--; }
    if (nm > 12) { nm = 1; na++; }
    irPara({ mes: `${na}-${String(nm).padStart(2, "0")}` });
  }

  function mover(id: string, data: string) {
    const item = lista.find((x) => x.id === id) ?? semDataLista.find((x) => x.id === id);
    if (!item || item.data === data) return;
    iniciar(async () => {
      reagendarOtimista({ id, data });
      const r = await reagendarAction(id, data);
      if (r?.erro) setAviso({ tipo: "erro", texto: r.erro });
      else if (r?.aviso) setAviso({ tipo: "ok", texto: r.aviso });
    });
  }

  const [ano, numMes] = mes.split("-").map(Number);
  const primeiro = isoDe(ano, numMes, 1);
  const inicioGrade = somaDias(primeiro, -diaDaSemana(primeiro));
  const dias = Array.from({ length: 42 }, (_, i) => somaDias(inicioGrade, i));
  const semanas = parseData(dias[35]).m !== numMes ? 5 : 6;
  const diasMes = dias.slice(0, semanas * 7);
  const diasSemana = Array.from({ length: 7 }, (_, i) => somaDias(semana, i));

  const nomeMes = MESES_LONGOS[numMes - 1];
  const titulo = vista === "semana" ? `${dataCurta(diasSemana[0])} – ${dataCurta(diasSemana[6])}` : `${nomeMes[0].toUpperCase()}${nomeMes.slice(1)} de ${ano}`;

  function chip(p: ItemConteudo, compacto: boolean) {
    const st = infoStatus(p.status);
    return (
      <Link
        key={p.id}
        href={`/conteudos/${p.id}`}
        draggable={podeEditar}
        onDragStart={(e) => {
          setArrastando(p.id);
          e.dataTransfer.setData("text/plain", p.id);
        }}
        onDragEnd={() => {
          setArrastando(null);
          setAlvo(null);
        }}
        className={cn(
          "flex items-center gap-1.5 rounded-md border border-zinc-200 bg-[#fffdfa] px-1.5 py-1 text-[11px] shadow-sm hover:border-brand-300 dark:border-zinc-700 dark:bg-zinc-800",
          podeEditar && "cursor-grab active:cursor-grabbing",
          arrastando === p.id && "opacity-40",
        )}
        title={`${p.clienteNome} · ${p.titulo} · ${st.label}`}
      >
        <span className={cn("h-2 w-2 shrink-0 rounded-full", COR_PONTO[st.cor])} />
        {!compacto && p.hora && <span className="shrink-0 tabular-nums text-zinc-400">{p.hora}</span>}
        <span className="truncate">{p.titulo}</span>
      </Link>
    );
  }

  function celula(dia: string, alta: boolean) {
    const doDia = lista.filter((p) => p.data === dia).sort((a, b) => (a.hora ?? "").localeCompare(b.hora ?? ""));
    const fora = vista === "mes" && parseData(dia).m !== numMes;
    const ehHoje = dia === hoje;
    return (
      <div
        key={dia}
        onDragOver={(e) => {
          if (!podeEditar) return;
          e.preventDefault();
          setAlvo(dia);
        }}
        onDragLeave={() => setAlvo((a) => (a === dia ? null : a))}
        onDrop={(e) => {
          e.preventDefault();
          setAlvo(null);
          mover(e.dataTransfer.getData("text/plain"), dia);
        }}
        className={cn(
          "group flex flex-col gap-1 border-b border-r border-zinc-100 p-1.5 transition dark:border-zinc-800",
          alta ? "min-h-80" : "min-h-28",
          fora && "bg-zinc-50/60 dark:bg-zinc-950/40",
          alvo === dia && "bg-brand-50 ring-2 ring-inset ring-brand-300 dark:bg-brand-900/30",
        )}
      >
        <div className="mb-0.5 flex items-center">
          <span
            className={cn(
              "grid h-6 w-6 place-items-center rounded-full text-xs",
              ehHoje ? "bg-vinho font-semibold text-white" : fora ? "text-zinc-300 dark:text-zinc-600" : "text-zinc-600 dark:text-zinc-300",
            )}
          >
            {parseData(dia).d}
          </span>
          {podeCriar && (
            <Link
              href={`/conteudos/novo?data=${dia}${filtros.clienteId ? `&cliente=${filtros.clienteId}` : ""}`}
              aria-label={`Novo conteúdo em ${dataCurta(dia)}`}
              className="ml-auto rounded p-0.5 text-zinc-400 opacity-0 hover:bg-zinc-100 hover:text-vinho focus:opacity-100 group-hover:opacity-100 dark:hover:bg-zinc-800"
            >
              <Plus size={12} />
            </Link>
          )}
        </div>
        {doDia.map((p) => chip(p, !alta))}
      </div>
    );
  }

  return (
    <>
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => navegar(-1)} aria-label="Anterior"><ChevronLeft size={16} /></Button>
          <Button variant="ghost" size="sm" onClick={() => navegar(1)} aria-label="Próximo"><ChevronRight size={16} /></Button>
          <Button variant="secondary" size="sm" onClick={() => irPara({ mes: hoje.slice(0, 7), semana: somaDias(hoje, -diaDaSemana(hoje)) })}>Hoje</Button>
          <h2 className="ml-2 font-semibold">{titulo}</h2>
          {carregando && <span className="ml-2 text-xs text-zinc-500">Atualizando…</span>}
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {!clienteFixo && (
            <Select aria-label="Cliente" value={filtros.clienteId} onChange={(e) => irPara({ cliente: e.target.value })}>
              <option value="">Todos os clientes</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </Select>
          )}
          <Select aria-label="Rede social" value={filtros.canal} onChange={(e) => irPara({ canal: e.target.value })}>
            <option value="">Todas as redes</option>
            {Object.entries(NOME_CANAL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <Select aria-label="Status" value={filtros.status} onChange={(e) => irPara({ status: e.target.value })}>
            <option value="">Todos os status</option>
            {STATUS_INFO.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </Select>
          <div className="flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-700">
            {(["mes", "semana", "lista"] as Vista[]).map((v) => (
              <button
                key={v}
                onClick={() => irPara({ vista: v })}
                className={cn("rounded-md px-3 py-1 text-xs font-medium capitalize", vista === v ? "bg-vinho text-white" : "text-zinc-600 dark:text-zinc-300")}
              >
                {v === "mes" ? "Mês" : v}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {aviso && (
        <p
          role="status"
          className={cn(
            "mb-4 rounded-lg px-4 py-2.5 text-sm",
            aviso.tipo === "erro"
              ? "border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
              : "border border-brand-200 bg-brand-50 text-brand-800 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-100",
          )}
        >
          {aviso.texto}
        </p>
      )}

      <div className={cn("grid gap-4", semDataLista.length > 0 && vista !== "lista" && "xl:grid-cols-[1fr_220px]")}>
        {vista !== "lista" ? (
          <Card className="overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-7 border-b border-zinc-200 text-center text-xs font-medium text-zinc-500 dark:border-zinc-800">
                {(vista === "semana" ? diasSemana : DIAS_SEMANA).map((d, i) => (
                  <div key={d} className="py-2">{vista === "semana" ? `${DIAS_SEMANA[i]} ${parseData(d).d}` : d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 border-l border-zinc-100 dark:border-zinc-800">
                {(vista === "mes" ? diasMes : diasSemana).map((d) => celula(d, vista === "semana"))}
              </div>
            </div>
          </Card>
        ) : (
          <Card>
            {lista.length === 0 && <p className="px-5 py-10 text-center text-sm text-zinc-500">Nada planejado neste mês com esses filtros.</p>}
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {[...lista]
                .sort((a, b) => `${a.data}${a.hora}`.localeCompare(`${b.data}${b.hora}`))
                .map((p) => {
                  const st = infoStatus(p.status);
                  return (
                    <li key={p.id}>
                      <Link href={`/conteudos/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <span className="w-24 text-sm tabular-nums text-zinc-500">{p.data ? dataCurta(p.data) : ""}{p.hora ? ` · ${p.hora}` : ""}</span>
                        <ClienteLogo nome={p.clienteNome} cor={p.clienteCor} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{p.titulo}</p>
                          <p className="text-xs text-zinc-500">{p.clienteNome} · {p.formato} · {NOME_CANAL[p.canal] ?? p.canal}</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <span className={cn("h-2 w-2 rounded-full", COR_PONTO[st.cor])} /> {st.label}
                        </span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </Card>
        )}

        {semDataLista.length > 0 && vista !== "lista" && (
          <Card className="h-fit p-3">
            <p className="mb-2 text-sm font-medium">Sem data ({semDataLista.length})</p>
            <p className="mb-3 text-xs text-zinc-500">{podeEditar ? "Arraste para um dia do calendário." : "Ainda não agendados."}</p>
            <div className="flex flex-col gap-1.5">{semDataLista.map((p) => chip(p, true))}</div>
          </Card>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-500">
        {STATUS_INFO.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full", COR_PONTO[s.cor])} /> {s.label}
          </span>
        ))}
      </div>
    </>
  );
}
