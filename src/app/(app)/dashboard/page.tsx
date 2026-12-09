import Link from "next/link";
import { Users, Layers, Clock, AlertTriangle, Wallet, Plus, CalendarDays } from "lucide-react";
import { Card, CardHeader, PageHeader, StatCard, StatusBadge, ClienteLogo, LinkButton, Avatar, Badge } from "@/components/ui";
import { BarChart } from "@/components/charts";
import {
  HOJE, clientes, conteudos, tarefas, transacoes, faturamentoMensal, getCliente, getUsuario,
} from "@/lib/mock";
import { brl, dataCurta, diffDias, CANAL_LABEL } from "@/lib/utils";

export default function DashboardPage() {
  const ativos = clientes.filter((c) => c.status === "ativo").length;
  const pausados = clientes.filter((c) => c.status === "pausado").length;
  const doMes = conteudos.filter((c) => c.data.startsWith("2026-12"));
  const publicados = doMes.filter((c) => c.status === "publicado").length;
  const emProducao = doMes.filter((c) => ["planejamento", "producao", "revisao"].includes(c.status)).length;
  const aguardando = conteudos.filter((c) => c.status === "aguardando");
  const alteracoes = conteudos.filter((c) => c.status === "alteracao");
  const atrasados = conteudos.filter((c) => c.data < HOJE && c.status !== "publicado");

  const proximas = conteudos
    .filter((c) => c.data >= HOJE && c.status !== "publicado")
    .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))
    .slice(0, 6);

  const tarefasHoje = tarefas
    .filter((t) => t.status !== "feito" && diffDias(t.prazo, HOJE) <= 2)
    .sort((a, b) => a.prazo.localeCompare(b.prazo));

  const receitas = transacoes.filter((t) => t.tipo === "receita");
  const recebido = receitas.filter((t) => t.status === "pago").reduce((s, t) => s + t.valor, 0);
  const pendente = receitas.filter((t) => t.status !== "pago").reduce((s, t) => s + t.valor, 0);

  return (
    <>
      <PageHeader
        title="Bom dia, Mariana 👋"
        sub="Quarta-feira, 9 de dezembro · aqui está o resumo da sua operação"
        actions={
          <>
            <LinkButton href="/calendario" variant="secondary">
              <CalendarDays size={16} /> Calendário
            </LinkButton>
            <LinkButton href="/conteudos/novo">
              <Plus size={16} /> Novo conteúdo
            </LinkButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clientes ativos" valor={ativos} detalhe={`${pausados} pausado · 0 inativos`} icon={<Users size={18} />} tom="brand" />
        <StatCard label="Conteúdos do mês" valor={doMes.length} detalhe={`${publicados} publicados · ${emProducao} em produção`} icon={<Layers size={18} />} />
        <StatCard
          label="Aguardando aprovação"
          valor={aguardando.length}
          detalhe={`${alteracoes.length} com alteração solicitada`}
          icon={<Clock size={18} />}
          tom="amber"
        />
        <StatCard
          label="Faturamento de dezembro"
          valor={brl(recebido + pendente)}
          detalhe={`${brl(recebido)} recebido · ${brl(pendente)} a receber`}
          icon={<Wallet size={18} />}
          tom="emerald"
        />
      </div>

      {atrasados.length > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertTriangle size={18} />
          <span>
            <strong>{atrasados.length} publicação atrasada:</strong>{" "}
            {atrasados.map((a) => `${a.titulo} (${getCliente(a.clienteId)?.empresa})`).join(", ")}
          </span>
          <Link href="/aprovacoes" className="ml-auto font-medium underline">
            Ver
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Próximas publicações" sub="Ordenadas por data e horário" action={<Link href="/calendario" className="text-xs font-medium text-brand-600 dark:text-brand-300">Ver calendário</Link>} />
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {proximas.map((c) => {
              const cli = getCliente(c.clienteId)!;
              return (
                <li key={c.id}>
                  <Link href={`/conteudos/${c.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <div className="w-14 text-center">
                      <p className="text-xs uppercase text-zinc-400">{dataCurta(c.data).split(" ")[1]}</p>
                      <p className="text-lg font-semibold leading-none">{dataCurta(c.data).split(" ")[0]}</p>
                    </div>
                    <ClienteLogo nome={cli.empresa} cor={cli.cor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.titulo}</p>
                      <p className="text-xs text-zinc-500">
                        {cli.empresa} · {c.formato} · {CANAL_LABEL[c.canal]} · {c.hora}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Tarefas e prazos" sub="Vencidas e próximas 48h" action={<Link href="/tarefas" className="text-xs font-medium text-brand-600 dark:text-brand-300">Todas</Link>} />
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {tarefasHoje.map((t) => {
              const u = getUsuario(t.responsavelId)!;
              const d = diffDias(t.prazo, HOJE);
              return (
                <li key={t.id} className="flex items-start gap-3 px-5 py-3">
                  <Avatar iniciais={u.iniciais} cor={u.cor} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{t.titulo}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">{getCliente(t.clienteId)?.empresa ?? "Interno"}</p>
                  </div>
                  <Badge cor={d < 0 ? "rose" : d === 0 ? "amber" : "zinc"}>
                    {d < 0 ? "Atrasada" : d === 0 ? "Hoje" : d === 1 ? "Amanhã" : dataCurta(t.prazo)}
                  </Badge>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Faturamento mensal" sub="Últimos 6 meses" />
          <div className="p-5">
            <BarChart dados={faturamentoMensal.map((f) => ({ label: f.mes, valor: f.valor }))} formato={brl} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Produtividade da equipe" sub="Conteúdos entregues em dezembro" />
          <ul className="space-y-4 p-5">
            {["u2", "u3", "u4"].map((id, i) => {
              const u = getUsuario(id)!;
              const total = conteudos.filter((c) => c.responsavelId === id).length || 3;
              const feitos = [6, 5, 3][i];
              return (
                <li key={id} className="flex items-center gap-3">
                  <Avatar iniciais={u.iniciais} cor={u.cor} size="sm" />
                  <div className="flex-1">
                    <div className="flex justify-between text-sm">
                      <span>{u.nome}</span>
                      <span className="tabular-nums text-zinc-500">
                        {feitos}/{total + feitos}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div className={`h-full rounded-full ${u.cor}`} style={{ width: `${(feitos / (total + feitos)) * 100}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </>
  );
}
