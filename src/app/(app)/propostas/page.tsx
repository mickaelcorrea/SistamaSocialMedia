"use client";

import { useState } from "react";
import { Plus, FileDown, Send, FileSignature, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardHeader, Input, Label, PageHeader, Textarea } from "@/components/ui";
import { propostas as base, servicosCatalogo, type Proposta } from "@/lib/mock";
import { brl, dataCurta } from "@/lib/utils";

const COR = { rascunho: "zinc", enviada: "sky", aprovada: "emerald", recusada: "rose" } as const;

export default function PropostasPage() {
  const [lista, setLista] = useState<Proposta[]>(base);
  const [editor, setEditor] = useState(false);
  const [itens, setItens] = useState<{ nome: string; preco: number; qtd: number }[]>([
    { ...servicosCatalogo[0], qtd: 1 },
  ]);
  const total = itens.reduce((s, i) => s + i.preco * i.qtd, 0);

  function enviar(id: string) {
    setLista((l) => l.map((p) => (p.id === id ? { ...p, status: "enviada", enviadaEm: "2026-12-09" } : p)));
  }

  return (
    <>
      <PageHeader title="Propostas" sub="Monte propostas a partir do catálogo e transforme as aprovadas em contrato" actions={<Button onClick={() => setEditor(!editor)}><Plus size={16} /> Nova proposta</Button>} />

      {editor && (
        <Card className="mb-6">
          <CardHeader title="Nova proposta" />
          <div className="grid gap-6 p-5 lg:grid-cols-2">
            <div className="space-y-4">
              <div><Label>Cliente ou empresa</Label><Input placeholder="Ex.: Padaria Trigo Bom" /></div>
              <div><Label>Título</Label><Input placeholder="Gestão de redes sociais" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Validade</Label><Input type="date" defaultValue="2026-12-23" /></div>
                <div><Label>Condições</Label><Input defaultValue="Mensal, vencimento dia 10" /></div>
              </div>
              <div><Label>Descrição</Label><Textarea rows={3} placeholder="Escopo, entregas, prazos…" /></div>
            </div>
            <div>
              <Label>Serviços do catálogo</Label>
              <div className="mb-3 flex flex-wrap gap-2">
                {servicosCatalogo.map((s) => (
                  <button
                    key={s.nome}
                    onClick={() => setItens((i) => [...i, { ...s, qtd: 1 }])}
                    className="rounded-full border border-zinc-200 px-3 py-1 text-xs hover:border-brand-300 dark:border-zinc-700"
                  >
                    + {s.nome}
                  </button>
                ))}
              </div>
              <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-700">
                {itens.map((i, idx) => (
                  <li key={idx} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="flex-1">{i.nome}</span>
                    <input
                      type="number"
                      min={1}
                      value={i.qtd}
                      onChange={(e) => setItens((l) => l.map((x, j) => (j === idx ? { ...x, qtd: Number(e.target.value) } : x)))}
                      className="w-14 rounded border border-zinc-200 px-2 py-1 text-right dark:border-zinc-700 dark:bg-zinc-900"
                    />
                    <span className="w-20 text-right tabular-nums">{brl(i.preco * i.qtd)}</span>
                    <button onClick={() => setItens((l) => l.filter((_, j) => j !== idx))} aria-label="Remover"><Trash2 size={14} className="text-zinc-400" /></button>
                  </li>
                ))}
                <li className="flex justify-between px-3 py-2 text-sm font-semibold"><span>Total mensal</span><span>{brl(total)}</span></li>
              </ul>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="secondary"><FileDown size={16} /> Pré-visualizar PDF</Button>
                <Button onClick={() => { setLista([{ id: `pr${lista.length + 1}`, clienteNome: "Nova proposta", titulo: "Gestão de redes sociais", valor: total, validade: "2026-12-23", status: "rascunho" }, ...lista]); setEditor(false); }}>Salvar rascunho</Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-zinc-500">
              <tr className="border-b border-zinc-100 dark:border-zinc-800">
                <th className="px-5 py-3 font-medium">Proposta</th>
                <th className="px-5 py-3 font-medium">Valor</th>
                <th className="px-5 py-3 font-medium">Validade</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {lista.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium">{p.titulo}</p>
                    <p className="text-xs text-zinc-500">{p.clienteNome}{p.enviadaEm && ` · enviada em ${dataCurta(p.enviadaEm)}`}</p>
                  </td>
                  <td className="px-5 py-3 tabular-nums">{brl(p.valor)}</td>
                  <td className="px-5 py-3 text-zinc-500">{dataCurta(p.validade)}</td>
                  <td className="px-5 py-3"><Badge cor={COR[p.status]}>{p.status}</Badge></td>
                  <td className="px-5 py-3 text-right">
                    {p.status === "rascunho" && <Button size="sm" variant="secondary" onClick={() => enviar(p.id)}><Send size={12} /> Enviar</Button>}
                    {p.status === "aprovada" && <Button size="sm" variant="secondary"><FileSignature size={12} /> Gerar contrato</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
