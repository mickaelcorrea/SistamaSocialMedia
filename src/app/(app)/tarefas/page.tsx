"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Avatar, Badge, Button, Card, Input, PageHeader, Select } from "@/components/ui";
import { HOJE, clientes, getCliente, getUsuario, tarefas as base, usuarios, type Tarefa } from "@/lib/mock";
import { cn, dataCurta, diffDias } from "@/lib/utils";

const COLUNAS: { id: Tarefa["status"]; label: string }[] = [
  { id: "a_fazer", label: "A fazer" },
  { id: "fazendo", label: "Fazendo" },
  { id: "feito", label: "Feito" },
];
const PRIO = { alta: "rose", media: "amber", baixa: "zinc" } as const;

export default function TarefasPage() {
  const [lista, setLista] = useState<Tarefa[]>(base);
  const [resp, setResp] = useState("todos");
  const [cli, setCli] = useState("todos");
  const [nova, setNova] = useState("");

  const vis = lista.filter((t) => (resp === "todos" || t.responsavelId === resp) && (cli === "todos" || t.clienteId === cli));

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!nova.trim()) return;
    setLista([{ id: `t${Date.now()}`, titulo: nova, responsavelId: "u1", prazo: HOJE, prioridade: "media", status: "a_fazer" }, ...lista]);
    setNova("");
  }

  const mover = (id: string, status: Tarefa["status"]) => setLista((l) => l.map((t) => (t.id === id ? { ...t, status } : t)));

  return (
    <>
      <PageHeader
        title="Tarefas"
        sub={`${lista.filter((t) => t.status !== "feito" && t.prazo < HOJE).length} atrasada(s) · ${lista.filter((t) => t.status !== "feito").length} em aberto`}
        actions={
          <>
            <Select value={resp} onChange={(e) => setResp(e.target.value)}>
              <option value="todos">Toda a equipe</option>
              {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
            </Select>
            <Select value={cli} onChange={(e) => setCli(e.target.value)}>
              <option value="todos">Todos os clientes</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.empresa}</option>)}
            </Select>
          </>
        }
      />

      <form onSubmit={adicionar} className="mb-6 flex max-w-xl gap-2">
        <Input value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova tarefa rápida e Enter…" />
        <Button type="submit"><Plus size={16} /> Adicionar</Button>
      </form>

      <div className="grid gap-4 lg:grid-cols-3">
        {COLUNAS.map((col) => {
          const itens = vis.filter((t) => t.status === col.id).sort((a, b) => a.prazo.localeCompare(b.prazo));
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
              <div className="flex min-h-24 flex-col gap-2">
                {itens.map((t) => {
                  const u = getUsuario(t.responsavelId)!;
                  const d = diffDias(t.prazo, HOJE);
                  return (
                    <Card key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)} className="cursor-grab p-3">
                      <label className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={t.status === "feito"}
                          onChange={() => mover(t.id, t.status === "feito" ? "a_fazer" : "feito")}
                          className="mt-0.5 h-4 w-4 accent-brand-600"
                        />
                        <span className={cn("text-sm", t.status === "feito" && "text-zinc-400 line-through")}>{t.titulo}</span>
                      </label>
                      <div className="mt-3 flex items-center gap-2 text-xs">
                        <Badge cor={PRIO[t.prioridade]}>{t.prioridade}</Badge>
                        <span className="truncate text-zinc-500">{getCliente(t.clienteId)?.empresa ?? "Interno"}</span>
                        <span className={cn("ml-auto whitespace-nowrap", t.status !== "feito" && d < 0 ? "font-medium text-rose-600" : "text-zinc-500")}>
                          {d === 0 ? "Hoje" : dataCurta(t.prazo)}
                        </span>
                        <Avatar iniciais={u.iniciais} cor={u.cor} size="sm" />
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
