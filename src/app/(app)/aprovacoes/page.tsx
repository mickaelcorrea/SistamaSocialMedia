"use client";

import Link from "next/link";
import { useState } from "react";
import { Link2, Copy, Ban, ExternalLink, Plus } from "lucide-react";
import { Badge, Button, Card, CardHeader, ClienteLogo, PageHeader, StatusBadge } from "@/components/ui";
import { HOJE, conteudos, getCliente, linksAprovacao } from "@/lib/mock";
import { dataCurta, diffDias, CANAL_LABEL } from "@/lib/utils";

const historico = [
  { quem: "Eduarda Bassi", cliente: "c6", conteudo: "Harmonização para a ceia de Natal", acao: "aprovou", versao: 3, quando: "07/12 às 16:42" },
  { quem: "Dr. Henrique Vidal", cliente: "c2", conteudo: "Depoimento — lentes de contato dental", acao: "pediu alteração", versao: 1, quando: "08/12 às 17:02" },
  { quem: "Dr. Henrique Vidal", cliente: "c2", conteudo: "5 mitos sobre clareamento dental", acao: "aprovou", versao: 1, quando: "05/12 às 09:15" },
  { quem: "Paulo Siqueira", cliente: "c4", conteudo: "Tour pelo decorado", acao: "reprovou", versao: 2, quando: "03/12 às 11:30" },
];

export default function AprovacoesPage() {
  const [links, setLinks] = useState(
    Object.entries(linksAprovacao).map(([token, v]) => ({ token, ...v, ativo: true })),
  );
  const [copiado, setCopiado] = useState<string | null>(null);

  const pendentes = conteudos.filter((c) => c.status === "aguardando" || c.status === "alteracao");

  function copiar(token: string) {
    navigator.clipboard?.writeText(`${location.origin}/aprovar/${token}`).catch(() => {});
    setCopiado(token);
    setTimeout(() => setCopiado(null), 2000);
  }

  return (
    <>
      <PageHeader title="Aprovações" sub="Acompanhe o que está com os clientes e gerencie os links de aprovação" />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Aguardando o cliente" sub={`${pendentes.length} conteúdos`} />
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {pendentes.map((p) => {
              const cli = getCliente(p.clienteId)!;
              const dias = diffDias(p.data, HOJE);
              return (
                <li key={p.id}>
                  <Link href={`/conteudos/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <ClienteLogo nome={cli.empresa} cor={cli.cor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.titulo}</p>
                      <p className="text-xs text-zinc-500">
                        {cli.empresa} · {p.formato} · {CANAL_LABEL[p.canal]} · v{p.versao}
                      </p>
                    </div>
                    <Badge cor={dias < 0 ? "rose" : dias <= 2 ? "amber" : "zinc"}>
                      {dias < 0 ? `Publicação atrasada` : `Publica ${dataCurta(p.data)}`}
                    </Badge>
                    <StatusBadge status={p.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Links de aprovação" sub="Únicos, com validade e revogáveis" action={<Button size="sm" variant="secondary"><Plus size={14} /> Novo</Button>} />
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {links.map((l) => {
              const cli = getCliente(l.clienteId)!;
              return (
                <li key={l.token} className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <Link2 size={14} className="text-zinc-400" />
                    <span className="text-sm font-medium">{cli.empresa}</span>
                    <Badge cor={l.ativo ? "emerald" : "zinc"} className="ml-auto">{l.ativo ? "ativo" : "revogado"}</Badge>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-zinc-500">/aprovar/{l.token}</p>
                  <p className="text-xs text-zinc-500">
                    {l.conteudoIds.length} conteúdos · expira {dataCurta(l.expira)}
                  </p>
                  {l.ativo && (
                    <div className="mt-2 flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => copiar(l.token)}>
                        <Copy size={12} /> {copiado === l.token ? "Copiado!" : "Copiar"}
                      </Button>
                      <Link href={`/aprovar/${l.token}`} target="_blank" className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
                        <ExternalLink size={12} /> Abrir
                      </Link>
                      <Button size="sm" variant="ghost" onClick={() => setLinks((ls) => ls.map((x) => (x.token === l.token ? { ...x, ativo: false } : x)))}>
                        <Ban size={12} /> Revogar
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500 dark:border-zinc-800">
            Clientes com login acessam pelo <Link href="/portal" className="font-medium text-brand-600 dark:text-brand-300">portal do cliente</Link>.
          </div>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="Histórico de decisões" sub="Registro de usuário, data, horário e versão" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-zinc-500">
                <tr className="border-b border-zinc-100 dark:border-zinc-800">
                  <th className="px-5 py-2 font-medium">Quem</th>
                  <th className="px-5 py-2 font-medium">Conteúdo</th>
                  <th className="px-5 py-2 font-medium">Decisão</th>
                  <th className="px-5 py-2 font-medium">Versão</th>
                  <th className="px-5 py-2 font-medium">Quando</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {historico.map((h, i) => (
                  <tr key={i}>
                    <td className="px-5 py-3">{h.quem}<span className="block text-xs text-zinc-500">{getCliente(h.cliente)?.empresa}</span></td>
                    <td className="px-5 py-3">{h.conteudo}</td>
                    <td className="px-5 py-3">
                      <Badge cor={h.acao === "aprovou" ? "emerald" : h.acao === "reprovou" ? "red" : "rose"}>{h.acao}</Badge>
                    </td>
                    <td className="px-5 py-3 tabular-nums">v{h.versao}</td>
                    <td className="px-5 py-3 text-zinc-500">{h.quando}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
