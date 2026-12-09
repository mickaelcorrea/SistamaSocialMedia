"use client";

import { useState } from "react";
import { Plus, ArrowDownCircle, ArrowUpCircle, AlertCircle, PiggyBank } from "lucide-react";
import { Badge, Button, Card, CardHeader, PageHeader, StatCard } from "@/components/ui";
import { Donut } from "@/components/charts";
import { clientes, getCliente, transacoes } from "@/lib/mock";
import { brl, cn, dataCurta } from "@/lib/utils";

const COR = { pago: "emerald", pendente: "amber", atrasado: "rose" } as const;
const PALETA = ["#7444f5", "#0ea5e9", "#f59e0b", "#10b981", "#ec4899", "#64748b"];

export default function FinanceiroPage() {
  const [aba, setAba] = useState<"todas" | "receita" | "despesa">("todas");
  const receitas = transacoes.filter((t) => t.tipo === "receita");
  const despesas = transacoes.filter((t) => t.tipo === "despesa");
  const somar = (l: typeof transacoes) => l.reduce((s, t) => s + t.valor, 0);
  const recebido = somar(receitas.filter((t) => t.status === "pago"));
  const aReceber = somar(receitas.filter((t) => t.status === "pendente"));
  const atrasado = somar(receitas.filter((t) => t.status === "atrasado"));
  const totalDespesas = somar(despesas);
  const lucro = somar(receitas) - totalDespesas;

  const porCliente = clientes
    .map((c, i) => ({ label: c.empresa, valor: c.status === "ativo" ? c.valor : 0, cor: PALETA[i % PALETA.length] }))
    .filter((p) => p.valor > 0);

  const vis = transacoes.filter((t) => aba === "todas" || t.tipo === aba).sort((a, b) => a.vencimento.localeCompare(b.vencimento));

  return (
    <>
      <PageHeader title="Financeiro" sub="Dezembro de 2026 · separado da assinatura da plataforma" actions={<Button><Plus size={16} /> Lançamento</Button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Recebido" valor={brl(recebido)} icon={<ArrowDownCircle size={18} />} tom="emerald" />
        <StatCard label="A receber" valor={brl(aReceber)} detalhe={`${receitas.filter((t) => t.status === "pendente").length} cobranças`} icon={<PiggyBank size={18} />} tom="brand" />
        <StatCard label="Inadimplência" valor={brl(atrasado)} detalhe="1 cliente em atraso" icon={<AlertCircle size={18} />} tom="rose" />
        <StatCard label="Lucro previsto" valor={brl(lucro)} detalhe={`${brl(totalDespesas)} em despesas`} icon={<ArrowUpCircle size={18} />} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Lançamentos"
            action={
              <div className="flex rounded-lg border border-zinc-200 p-0.5 text-xs dark:border-zinc-700">
                {(["todas", "receita", "despesa"] as const).map((a) => (
                  <button key={a} onClick={() => setAba(a)} className={cn("rounded-md px-3 py-1 capitalize", aba === a ? "bg-brand-600 text-white" : "")}>
                    {a === "todas" ? "Todas" : a + "s"}
                  </button>
                ))}
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-zinc-500">
                <tr className="border-b border-zinc-100 dark:border-zinc-800">
                  <th className="px-5 py-2 font-medium">Descrição</th>
                  <th className="px-5 py-2 font-medium">Categoria</th>
                  <th className="px-5 py-2 font-medium">Vencimento</th>
                  <th className="px-5 py-2 font-medium">Status</th>
                  <th className="px-5 py-2 text-right font-medium">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {vis.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-3">
                      {t.descricao}
                      {t.clienteId && <span className="block text-xs text-zinc-500">{getCliente(t.clienteId)?.empresa}</span>}
                    </td>
                    <td className="px-5 py-3 text-zinc-500">{t.categoria}</td>
                    <td className="px-5 py-3 text-zinc-500">{dataCurta(t.vencimento)}</td>
                    <td className="px-5 py-3"><Badge cor={COR[t.status]}>{t.status}</Badge></td>
                    <td className={cn("px-5 py-3 text-right font-medium tabular-nums", t.tipo === "despesa" ? "text-rose-600" : "text-emerald-600")}>
                      {t.tipo === "despesa" ? "−" : "+"} {brl(t.valor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="Faturamento por cliente" sub="Mensalidades ativas" />
          <div className="p-5">
            <Donut partes={porCliente} />
          </div>
        </Card>
      </div>
    </>
  );
}
