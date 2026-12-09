"use client";

import { useState } from "react";
import { Check, MessageSquare, X, CalendarDays, ShieldCheck } from "lucide-react";
import { ArtePreview, Badge, Button, Card, ClienteLogo, Textarea } from "./ui";
import { getCliente, getConteudo, organizacao, type Conteudo } from "@/lib/mock";
import { cn, dataLonga, CANAL_LABEL } from "@/lib/utils";

type Decisao = { tipo: "aprovado" | "alteracao" | "reprovado"; comentario?: string; quando: string };

export function PortalAprovacao({
  clienteId,
  conteudoIds,
  modo,
  expira,
}: {
  clienteId: string;
  conteudoIds: string[];
  modo: "link" | "login";
  expira?: string;
}) {
  const cli = getCliente(clienteId)!;
  // O portal só recebe conteúdos deste cliente: o filtro real acontecerá no backend
  const posts = conteudoIds.map((id) => getConteudo(id)!).filter((p) => p.clienteId === clienteId);
  const [decisoes, setDecisoes] = useState<Record<string, Decisao>>({});
  const [abrindo, setAbrindo] = useState<string | null>(null);
  const [texto, setTexto] = useState("");

  function decidir(p: Conteudo, tipo: Decisao["tipo"]) {
    if (tipo !== "aprovado" && !texto.trim()) return;
    setDecisoes((d) => ({ ...d, [p.id]: { tipo, comentario: texto, quando: "09/12/2026 às 22:15" } }));
    setTexto("");
    setAbrindo(null);
  }

  const pendentes = posts.filter((p) => !decisoes[p.id]).length;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4">
          <ClienteLogo nome={cli.empresa} cor={cli.cor} />
          <div className="flex-1">
            <p className="font-semibold">{cli.empresa}</p>
            <p className="text-xs text-zinc-500">Conteúdos preparados por {organizacao.nome}</p>
          </div>
          {modo === "link" ? (
            <Badge cor="zinc"><ShieldCheck size={12} /> Link seguro{expira && ` · válido até ${dataLonga(expira)}`}</Badge>
          ) : (
            <Badge cor="brand">Olá, {cli.responsavel.split(" ")[0]}</Badge>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          {pendentes > 0 ? `${pendentes} conteúdo${pendentes > 1 ? "s" : ""} aguardando sua aprovação` : "Tudo revisado. Obrigado!"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Revise cada peça e aprove ou peça ajustes. Sua resposta fica registrada com data, horário e versão.
        </p>

        <div className="mt-6 space-y-6">
          {posts.map((p) => {
            const d = decisoes[p.id];
            return (
              <Card key={p.id} className="overflow-hidden">
                <div className="grid gap-0 md:grid-cols-[280px_1fr]">
                  <ArtePreview cor={cli.cor} titulo={p.titulo} formato={p.formato} className="rounded-none md:aspect-auto md:h-full md:min-h-72" />
                  <div className="flex flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <Badge>{p.formato}</Badge>
                      <span>{CANAL_LABEL[p.canal]}</span>
                      <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {dataLonga(p.data)} às {p.hora}</span>
                      <span className="ml-auto">Versão {p.versao}</span>
                    </div>
                    <h2 className="mt-3 text-lg font-semibold">{p.titulo}</h2>
                    <p className="mt-2 whitespace-pre-line text-sm text-zinc-700 dark:text-zinc-300">
                      {p.legenda || "Legenda em produção."}
                    </p>
                    {p.hashtags && <p className="mt-2 text-sm text-brand-600 dark:text-brand-300">{p.hashtags}</p>}
                    {p.comentarios.filter((c) => !c.interno).map((c, i) => (
                      <p key={i} className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                        Você comentou: “{c.texto}”
                      </p>
                    ))}

                    <div className="mt-auto pt-5">
                      {d ? (
                        <div
                          className={cn(
                            "rounded-lg p-3 text-sm",
                            d.tipo === "aprovado"
                              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                              : "bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
                          )}
                        >
                          <p className="font-medium">
                            {d.tipo === "aprovado" ? "✓ Aprovado" : d.tipo === "alteracao" ? "Alteração solicitada" : "Reprovado"} em {d.quando} · versão {p.versao}
                          </p>
                          {d.comentario && <p className="mt-1">“{d.comentario}”</p>}
                        </div>
                      ) : abrindo === p.id ? (
                        <div>
                          <Textarea rows={3} autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Descreva o que você gostaria de ajustar…" />
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button onClick={() => decidir(p, "alteracao")} disabled={!texto.trim()}>Enviar pedido de alteração</Button>
                            <Button variant="ghost" onClick={() => decidir(p, "reprovado")} disabled={!texto.trim()}>Reprovar</Button>
                            <Button variant="ghost" onClick={() => setAbrindo(null)}>Cancelar</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <Button variant="success" onClick={() => decidir(p, "aprovado")}><Check size={16} /> Aprovar</Button>
                          <Button variant="secondary" onClick={() => setAbrindo(p.id)}><MessageSquare size={16} /> Pedir alteração</Button>
                          <Button variant="ghost" onClick={() => setAbrindo(p.id)}><X size={16} /> Reprovar</Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <p className="mt-10 text-center text-xs text-zinc-400">
          Você só vê conteúdos da {cli.empresa}. Feito com Pauta.
        </p>
      </main>
    </div>
  );
}
