"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input, Select } from "@/components/ui";

export type FiltrosHistorico = { cliente: string; decisao: string; origem: string; dias: string; q: string };

/** Filtros do histórico de decisões. Ficam no endereço (h_*), então dá para recarregar ou mandar o link. */
export function FiltroHistorico({ clientes, atual }: { clientes: { id: string; nome: string }[]; atual: FiltrosHistorico }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [busca, setBusca] = useState(atual.q);
  const [carregando, iniciar] = useTransition();

  function aplicar(m: Partial<FiltrosHistorico>) {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries({ ...atual, ...m })) {
      if (v) q.set(`h_${k}`, v);
      else q.delete(`h_${k}`);
    }
    q.delete("h_limite"); // filtro novo volta para a primeira página
    iniciar(() => router.replace(q.size ? `${path}?${q}` : path, { scroll: false }));
  }

  // Busca enquanto digita, com uma pequena espera
  useEffect(() => {
    if (busca === atual.q) return;
    const t = setTimeout(() => aplicar({ q: busca.trim() }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca]);

  const ativo = Boolean(atual.cliente || atual.decisao || atual.origem || atual.dias || atual.q);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
      <div className="relative min-w-48 flex-1">
        <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
        <Input aria-label="Buscar no histórico" placeholder="Buscar por conteúdo, pessoa ou comentário" value={busca} onChange={(e) => setBusca(e.target.value)} className="pl-8" />
      </div>
      <Select aria-label="Cliente" value={atual.cliente} onChange={(e) => aplicar({ cliente: e.target.value })}>
        <option value="">Todos os clientes</option>
        {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
      </Select>
      <Select aria-label="Decisão" value={atual.decisao} onChange={(e) => aplicar({ decisao: e.target.value })}>
        <option value="">Todas as decisões</option>
        <option value="aprovado">Aprovou</option>
        <option value="alteracao">Pediu alteração</option>
        <option value="reprovado">Reprovou</option>
      </Select>
      <Select aria-label="Quem decidiu" value={atual.origem} onChange={(e) => aplicar({ origem: e.target.value })}>
        <option value="">Cliente e equipe</option>
        <option value="link">Só o cliente</option>
        <option value="equipe">Só a equipe</option>
      </Select>
      <Select aria-label="Período" value={atual.dias} onChange={(e) => aplicar({ dias: e.target.value })}>
        <option value="">Todo o período</option>
        <option value="7">Últimos 7 dias</option>
        <option value="30">Últimos 30 dias</option>
        <option value="90">Últimos 90 dias</option>
      </Select>
      {ativo && (
        <button
          type="button"
          onClick={() => { setBusca(""); aplicar({ cliente: "", decisao: "", origem: "", dias: "", q: "" }); }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800"
        >
          <X size={13} /> Limpar
        </button>
      )}
      {carregando && <span className="text-xs text-zinc-500">Filtrando…</span>}
    </div>
  );
}
