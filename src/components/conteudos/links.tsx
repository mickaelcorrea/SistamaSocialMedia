"use client";

import { useState, useTransition } from "react";
import { Ban, Copy, ExternalLink, Link2, MessageCircle } from "lucide-react";
import { Badge, Button, Card, CardHeader, Select } from "@/components/ui";
import { criarLinkAction, revogarLinkAction } from "@/app/(app)/conteudos/actions";
import { dataCurta } from "@/lib/utils";
import { useAbrirWhats } from "./whatsapp";

type Link_ = { id: string; token: string; cliente: string; telefone: string; responsavel: string; pendentes: number; expira: string };

export function GerenciarLinks({
  agencia, clientes, links, podeCriar, podeRevogar,
}: { agencia: string; clientes: { id: string; nome: string; pendentes: boolean }[]; links: Link_[]; podeCriar: boolean; podeRevogar: boolean }) {
  const [clienteId, setClienteId] = useState(clientes.find((c) => c.pendentes)?.id ?? clientes[0]?.id ?? "");
  const [dias, setDias] = useState("7");
  const [copiado, setCopiado] = useState<string | null>(null);
  const abrirWhats = useAbrirWhats();
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  const url = (token: string) => `${window.location.origin}/aprovar/${token}`;

  async function copiar(chave: string, token: string) {
    try {
      await navigator.clipboard.writeText(url(token));
      setCopiado(chave);
      setTimeout(() => setCopiado(null), 2000);
    } catch {
      setErro("Não foi possível copiar automaticamente. Abra o link e copie da barra de endereço.");
    }
  }

  return (
    <Card>
      <CardHeader title="Links de aprovação" sub="Únicos, com validade e revogáveis" />
      {erro && <p role="alert" className="mx-5 mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{erro}</p>}
      {podeCriar && clientes.length > 0 && (
        <div className="space-y-2 border-b border-zinc-100 p-5 dark:border-zinc-800">
          <Select aria-label="Cliente do link" value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="w-full">
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}{c.pendentes ? " · tem conteúdo aguardando" : ""}</option>
            ))}
          </Select>
          <div className="flex gap-2">
            <Select aria-label="Validade" value={dias} onChange={(e) => setDias(e.target.value)} className="flex-1">
              <option value="3">Vale 3 dias</option>
              <option value="7">Vale 7 dias</option>
              <option value="15">Vale 15 dias</option>
              <option value="30">Vale 30 dias</option>
            </Select>
            <Button
              disabled={pendente || !clienteId}
              onClick={() =>
                iniciar(async () => {
                  setErro(null);
                  const r = await criarLinkAction(clienteId, Number(dias));
                  if (r.erro) return setErro(r.erro);
                  if (r.token) await copiar("novo", r.token);
                })
              }
            >
              <Link2 size={14} /> {copiado === "novo" ? "Copiado!" : "Gerar e copiar"}
            </Button>
          </div>
          <p className="text-[11px] text-zinc-500">O cliente vê só os conteúdos dele que estão aguardando aprovação.</p>
        </div>
      )}
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {links.length === 0 && <li className="px-5 py-4 text-sm text-zinc-500">Nenhum link ativo.</li>}
        {links.map((l) => (
          <li key={l.id} className="px-5 py-3">
            <div className="flex items-center gap-2">
              <Link2 size={14} className="text-zinc-400" />
              <span className="truncate text-sm font-medium">{l.cliente}</span>
              <Badge cor="emerald" className="ml-auto">até {dataCurta(l.expira)}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              <Button size="sm" variant="ghost" onClick={() => abrirWhats({ ...l, agencia, titulo: "", total: l.pendentes })}>
                <MessageCircle size={12} /> WhatsApp
              </Button>
              <Button size="sm" variant="ghost" onClick={() => copiar(l.id, l.token)}>
                <Copy size={12} /> {copiado === l.id ? "Copiado!" : "Copiar"}
              </Button>
              <a
                href={`/aprovar/${l.token}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <ExternalLink size={12} /> Abrir
              </a>
              {podeRevogar && (
                <Button size="sm" variant="ghost" disabled={pendente} onClick={() => iniciar(async () => { await revogarLinkAction(l.id); })}>
                  <Ban size={12} /> Revogar
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
