"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Building2, TrendingUp, UserMinus, AlertCircle, Pencil, Plus, Sparkles, HardDrive } from "lucide-react";
import { Logo, ThemeToggle } from "@/components/shell";
import { Badge, Button, Card, CardHeader, Input, Label, StatCard } from "@/components/ui";
import { BarChart } from "@/components/charts";
import { assinantes, mrrHistorico, planosSaaS } from "@/lib/mock";
import { brl, dataCurta } from "@/lib/utils";

const COR = { ativo: "emerald", teste: "sky", inadimplente: "rose", cancelado: "zinc" } as const;

const logs = [
  { quando: "09/12 21:58", evento: "Webhook Asaas: PAYMENT_CONFIRMED", org: "Rede Criativa", nivel: "info" },
  { quando: "09/12 20:14", evento: "Pagamento recusado (cartão)", org: "Conecta Digital", nivel: "erro" },
  { quando: "09/12 18:03", evento: "Plano alterado: Starter → Pro", org: "Agência Maré", nivel: "info" },
  { quando: "09/12 11:40", evento: "Token do Instagram expirado", org: "Studio Lumen", nivel: "aviso" },
];

export default function AdminPage() {
  const [editando, setEditando] = useState<string | null>(null);
  const mrr = mrrHistorico[mrrHistorico.length - 1].valor;
  const total = planosSaaS.reduce((s, p) => s + p.assinantes, 0);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-3">
          <Logo />
          <Badge cor="rose">Superadmin</Badge>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-zinc-500"><ArrowLeft size={14} /> Voltar ao app</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">Painel da plataforma</h1>
        <p className="mt-1 text-sm text-zinc-500">Dados administrativos do SaaS, separados dos dados dos assinantes</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="MRR" valor={brl(mrr)} detalhe={`ARR ${brl(mrr * 12)}`} icon={<TrendingUp size={18} />} tom="brand" />
          <StatCard label="Assinantes" valor={total} detalhe="+18 novos em dezembro" icon={<Building2 size={18} />} />
          <StatCard label="Churn mensal" valor="2,4%" detalhe="6 cancelamentos em 30 dias" icon={<UserMinus size={18} />} tom="amber" />
          <StatCard label="Inadimplentes" valor="9" detalhe={`${brl(1341)} em aberto`} icon={<AlertCircle size={18} />} tom="rose" />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader title="Receita recorrente (MRR)" sub="Últimos 6 meses" />
            <div className="p-5"><BarChart dados={mrrHistorico.map((m) => ({ label: m.mes, valor: m.valor }))} formato={brl} /></div>
          </Card>
          <Card>
            <CardHeader title="Uso da plataforma" />
            <div className="space-y-4 p-5 text-sm">
              <div className="flex items-center gap-3"><Sparkles size={16} className="text-brand-500" /><span className="flex-1">Créditos de IA consumidos</span><span className="font-medium">184.300</span></div>
              <div className="flex items-center gap-3"><HardDrive size={16} className="text-sky-500" /><span className="flex-1">Armazenamento total</span><span className="font-medium">3,8 TB</span></div>
              <div className="flex items-center gap-3"><Building2 size={16} className="text-emerald-500" /><span className="flex-1">Clientes finais cadastrados</span><span className="font-medium">2.914</span></div>
              <p className="border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800">Custo estimado de IA no mês: {brl(1240)}</p>
            </div>
          </Card>

          <Card className="xl:col-span-3">
            <CardHeader title="Planos comerciais" sub="Editáveis sem mexer no código" action={<Button size="sm"><Plus size={14} /> Novo plano</Button>} />
            <div className="grid gap-4 p-5 md:grid-cols-3">
              {planosSaaS.map((p) => (
                <div key={p.id} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-700">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{p.nome}</p>
                    <Badge cor="emerald">ativo</Badge>
                  </div>
                  {editando === p.id ? (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div><Label>Mensal (R$)</Label><Input type="number" defaultValue={p.mensal} /></div>
                      <div><Label>Anual (R$)</Label><Input type="number" defaultValue={p.anual} /></div>
                      <div><Label>Clientes</Label><Input type="number" defaultValue={p.clientes} /></div>
                      <div><Label>Colaboradores</Label><Input type="number" defaultValue={p.colaboradores} /></div>
                      <div><Label>Armazenamento (GB)</Label><Input type="number" defaultValue={p.armazenamentoGb} /></div>
                      <div><Label>Créditos IA</Label><Input type="number" defaultValue={p.creditosIA} /></div>
                      <Button size="sm" className="col-span-2" onClick={() => setEditando(null)}>Salvar</Button>
                    </div>
                  ) : (
                    <>
                      <p className="mt-2 text-xl font-semibold">{brl(p.mensal)}<span className="text-sm font-normal text-zinc-500">/mês</span></p>
                      <p className="mt-2 text-xs text-zinc-500">{p.clientes} clientes · {p.colaboradores} colab. · {p.armazenamentoGb} GB · {p.creditosIA} IA</p>
                      <div className="mt-3 flex items-center justify-between text-sm">
                        <span>{p.assinantes} assinantes</span>
                        <Button size="sm" variant="ghost" onClick={() => setEditando(p.id)}><Pencil size={12} /> Editar</Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="xl:col-span-2">
            <CardHeader title="Organizações assinantes" />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-zinc-500">
                  <tr className="border-b border-zinc-100 dark:border-zinc-800">
                    <th className="px-5 py-2 font-medium">Organização</th>
                    <th className="px-5 py-2 font-medium">Plano</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                    <th className="px-5 py-2 font-medium">Clientes</th>
                    <th className="px-5 py-2 font-medium">Desde</th>
                    <th className="px-5 py-2 text-right font-medium">MRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {assinantes.map((a) => (
                    <tr key={a.id}>
                      <td className="px-5 py-3">{a.nome}<span className="block text-xs text-zinc-500">{a.dono}</span></td>
                      <td className="px-5 py-3">{a.plano}</td>
                      <td className="px-5 py-3"><Badge cor={COR[a.status as keyof typeof COR]}>{a.status}</Badge></td>
                      <td className="px-5 py-3 tabular-nums">{a.clientes}</td>
                      <td className="px-5 py-3 text-zinc-500">{dataCurta(a.desde)}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{brl(a.mrr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader title="Logs e eventos" sub="Auditoria e webhooks" />
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {logs.map((l, i) => (
                <li key={i} className="px-5 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${l.nivel === "erro" ? "bg-rose-500" : l.nivel === "aviso" ? "bg-amber-500" : "bg-emerald-500"}`} />
                    <span className="flex-1">{l.evento}</span>
                  </div>
                  <p className="ml-4 text-xs text-zinc-500">{l.org} · {l.quando}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </main>
    </div>
  );
}
