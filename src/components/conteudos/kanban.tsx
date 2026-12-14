"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { CheckSquare, Plus } from "lucide-react";
import { Card, ClienteLogo } from "@/components/ui";
import { mudarStatusAction } from "@/app/(app)/conteudos/actions";
import { STATUS_INFO, NOME_CANAL, type ItemConteudo } from "@/lib/conteudo-ui";
import type { StatusConteudo } from "@/db/schema";
import { cn, COR_PONTO, dataCurta } from "@/lib/utils";

export function Kanban({ itens, podeEditar }: { itens: ItemConteudo[]; podeEditar: boolean }) {
  // Move o card na hora; se o servidor recusar, volta sozinho para o estado real
  const [lista, moverOtimista] = useOptimistic(itens, (atual, m: { id: string; status: StatusConteudo }) =>
    atual.map((x) => (x.id === m.id ? { ...x, status: m.status } : x)),
  );
  const [alvo, setAlvo] = useState<StatusConteudo | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [, iniciar] = useTransition();

  function mover(id: string, status: StatusConteudo) {
    const item = lista.find((x) => x.id === id);
    if (!item || item.status === status) return;
    iniciar(async () => {
      moverOtimista({ id, status });
      const r = await mudarStatusAction(id, status);
      if (r?.erro) setAviso({ tipo: "erro", texto: r.erro });
      else if (r?.aviso) setAviso({ tipo: "ok", texto: r.aviso });
    });
  }

  return (
    <>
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
      <div className="-mx-4 overflow-x-auto px-4 pb-4 lg:-mx-8 lg:px-8">
        <div className="flex gap-4">
          {STATUS_INFO.map((s) => {
            const col = lista.filter((p) => p.status === s.id);
            return (
              <div
                key={s.id}
                onDragOver={(e) => {
                  if (!podeEditar) return;
                  e.preventDefault();
                  setAlvo(s.id);
                }}
                onDragLeave={() => setAlvo(null)}
                onDrop={(e) => {
                  setAlvo(null);
                  mover(e.dataTransfer.getData("text/plain"), s.id);
                }}
                className={cn(
                  "flex w-72 shrink-0 flex-col rounded-xl bg-zinc-100/70 p-2 transition dark:bg-zinc-900/60",
                  alvo === s.id && "ring-2 ring-brand-300",
                )}
              >
                <div className="flex items-center gap-2 px-2 py-2">
                  <span className={cn("h-2 w-2 rounded-full", COR_PONTO[s.cor])} />
                  <span className="text-sm font-medium">{s.label}</span>
                  <span className="ml-auto rounded-full bg-white px-2 text-xs text-zinc-500 dark:bg-zinc-800">{col.length}</span>
                </div>
                <div className="flex min-h-24 flex-col gap-2">
                  {col.map((p) => (
                    <Link
                      key={p.id}
                      href={`/conteudos/${p.id}`}
                      draggable={podeEditar}
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
                    >
                      <Card className={cn("p-3 transition hover:border-brand-300 dark:hover:border-brand-700", podeEditar && "cursor-grab active:cursor-grabbing")}>
                        <div className="mb-2 flex items-center gap-2">
                          <ClienteLogo nome={p.clienteNome} cor={p.clienteCor} size="sm" />
                          <span className="truncate text-xs text-zinc-500">{p.clienteNome}</span>
                          {p.versao > 1 && <span className="ml-auto text-[10px] text-zinc-400">v{p.versao}</span>}
                        </div>
                        <p className="text-sm font-medium leading-snug">{p.titulo}</p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {p.formato} · {NOME_CANAL[p.canal] ?? p.canal}
                        </p>
                        <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
                          <span>{p.data ? `${dataCurta(p.data)}${p.hora ? ` · ${p.hora}` : ""}` : "Sem data"}</span>
                          {p.checklistTotal > 0 && (
                            <span className="ml-auto inline-flex items-center gap-1">
                              <CheckSquare size={12} /> {p.checklistFeitos}/{p.checklistTotal}
                            </span>
                          )}
                        </div>
                      </Card>
                    </Link>
                  ))}
                  {podeEditar && s.id === "ideia" && (
                    <Link
                      href="/conteudos/novo"
                      className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-zinc-300 py-2 text-xs text-zinc-500 hover:border-vinho hover:text-vinho dark:border-zinc-700"
                    >
                      <Plus size={14} /> Nova ideia
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
