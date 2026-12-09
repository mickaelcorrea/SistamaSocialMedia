"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, MessageSquare, CheckSquare } from "lucide-react";
import { Avatar, Card, ClienteLogo, LinkButton, PageHeader, Select } from "@/components/ui";
import { STATUS, clientes, conteudos as base, getCliente, getUsuario, type Conteudo, type StatusConteudo } from "@/lib/mock";
import { cn, COR_PONTO, dataCurta, CANAL_LABEL } from "@/lib/utils";

export default function ConteudosPage() {
  const [posts, setPosts] = useState<Conteudo[]>(base);
  const [fCliente, setFCliente] = useState("todos");
  const [alvo, setAlvo] = useState<StatusConteudo | null>(null);

  const visiveis = posts.filter((p) => fCliente === "todos" || p.clienteId === fCliente);

  function mover(id: string, status: StatusConteudo) {
    setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)));
  }

  return (
    <>
      <PageHeader
        title="Produção de conteúdo"
        sub="Arraste os cards entre as etapas do fluxo"
        actions={
          <>
            <Select value={fCliente} onChange={(e) => setFCliente(e.target.value)}>
              <option value="todos">Todos os clientes</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>{c.empresa}</option>
              ))}
            </Select>
            <LinkButton href="/conteudos/novo">
              <Plus size={16} /> Novo conteúdo
            </LinkButton>
          </>
        }
      />

      <div className="-mx-4 overflow-x-auto px-4 pb-4 lg:-mx-8 lg:px-8">
        <div className="flex gap-4">
          {STATUS.map((s) => {
            const col = visiveis.filter((p) => p.status === s.id);
            return (
              <div
                key={s.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setAlvo(s.id);
                }}
                onDragLeave={() => setAlvo(null)}
                onDrop={(e) => {
                  mover(e.dataTransfer.getData("text/plain"), s.id);
                  setAlvo(null);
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
                  {col.map((p) => {
                    const cli = getCliente(p.clienteId)!;
                    const u = getUsuario(p.responsavelId)!;
                    const feitos = p.checklist.filter((c) => c.feito).length;
                    return (
                      <Link
                        key={p.id}
                        href={`/conteudos/${p.id}`}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
                      >
                        <Card className="cursor-grab p-3 transition hover:border-brand-300 active:cursor-grabbing dark:hover:border-brand-700">
                          <div className="mb-2 flex items-center gap-2">
                            <ClienteLogo nome={cli.empresa} cor={cli.cor} size="sm" />
                            <span className="truncate text-xs text-zinc-500">{cli.empresa}</span>
                          </div>
                          <p className="text-sm font-medium leading-snug">{p.titulo}</p>
                          <p className="mt-1 text-xs text-zinc-500">
                            {p.formato} · {CANAL_LABEL[p.canal]}
                          </p>
                          <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
                            <span>{dataCurta(p.data)}</span>
                            {p.checklist.length > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <CheckSquare size={12} /> {feitos}/{p.checklist.length}
                              </span>
                            )}
                            {p.comentarios.length > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <MessageSquare size={12} /> {p.comentarios.length}
                              </span>
                            )}
                            <span className="ml-auto">
                              <Avatar iniciais={u.iniciais} cor={u.cor} size="sm" />
                            </span>
                          </div>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
