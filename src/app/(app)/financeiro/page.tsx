import Link from "next/link";
import { AlertCircle, ArrowDownCircle, ArrowUpCircle, ChevronLeft, ChevronRight, PiggyBank } from "lucide-react";
import { Card, CardHeader, Empty, PageHeader, StatCard } from "@/components/ui";
import { Donut } from "@/components/charts";
import { Lancamentos, MensalidadesPendentes, NovoLancamento } from "@/components/financeiro";
import { NovaVisita } from "@/components/nova-visita";
import { hojeSP } from "@/lib/conteudo-ui";
import { mesValido, resumir, somaMeses, type LancamentoVista } from "@/lib/financeiro";
import { pode } from "@/lib/permissions";
import { brlCentavos, MESES_LONGOS } from "@/lib/utils";
import { listarClientes } from "@/server/clientes";
import { obterContexto } from "@/server/contexto";
import { listarLancamentos, mensalidadesPendentes } from "@/server/financeiro";

const PALETA = ["#531b24", "#8a3b44", "#c6b7a2", "#ad6168", "#7d6c5e", "#e2d5c3"];
const nomeDoMes = (mes: string) => `${MESES_LONGOS[Number(mes.slice(5)) - 1]} de ${mes.slice(0, 4)}`;

// Menor no celular, para caber em duas colunas
const Dinheiro = ({ v }: { v: string }) => <span className="whitespace-nowrap text-base sm:text-2xl">{v}</span>;

export default async function FinanceiroPage({ searchParams }: PageProps<"/financeiro">) {
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "financeiro", "read")) {
    return (
      <>
        <PageHeader title="Financeiro" />
        <Card><Empty>Só o proprietário e os administradores da agência veem o financeiro.</Empty></Card>
      </>
    );
  }
  const sp = await searchParams;
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const hoje = hojeSP();
  const mes = typeof sp.mes === "string" && mesValido(sp.mes) ? sp.mes : hoje.slice(0, 7);
  const [{ doMes, anteriores }, pendentes, clientes] = await Promise.all([
    listarLancamentos(ator, mes, hoje),
    mensalidadesPendentes(ator, mes),
    listarClientes(ator),
  ]);

  const r = resumir(doMes, hoje);
  const atrasadoAntes = resumir(anteriores, hoje);
  const qtdAtrasado = r.qtdAtrasado + atrasadoAntes.qtdAtrasado;
  const vista = (l: (typeof doMes)[number]): LancamentoVista => ({
    id: l.id, tipo: l.tipo, descricao: l.descricao, categoria: l.categoria, valorCentavos: l.valorCentavos, vencimento: l.vencimento,
    pagoEm: l.pagoEm, clienteId: l.clienteId, clienteNome: l.clienteNome, emSerie: !!l.serie,
    permuta: l.permuta, permutaDescricao: l.permutaDescricao,
  });
  const opcoes = clientes.map((c) => ({ id: c.id, nome: c.empresa }));

  // Maiores clientes do mês; o resto vira "Outros"
  const porCliente = new Map<string, number>();
  for (const l of doMes) if (l.tipo === "receita" && !l.permuta) porCliente.set(l.clienteNome ?? "Sem cliente", (porCliente.get(l.clienteNome ?? "Sem cliente") ?? 0) + l.valorCentavos);
  const ordem = [...porCliente].sort((a, b) => b[1] - a[1]);
  const fatias = ordem.length > 6 ? [...ordem.slice(0, 5), ["Outros", ordem.slice(5).reduce((s, [, v]) => s + v, 0)] as [string, number]] : ordem;

  const seta = "rounded-lg border border-zinc-200 bg-[#fffdfa] p-2 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800";

  return (
    <>
      <PageHeader title="Financeiro" sub="Entradas e saídas da sua agência" />

      <div className="mb-4 flex items-center gap-2">
        <Link href={`/financeiro?mes=${somaMeses(mes, -1)}`} aria-label="Mês anterior" className={seta}><ChevronLeft size={16} /></Link>
        <h2 className="min-w-40 text-center font-semibold first-letter:uppercase">{nomeDoMes(mes)}</h2>
        <Link href={`/financeiro?mes=${somaMeses(mes, 1)}`} aria-label="Próximo mês" className={seta}><ChevronRight size={16} /></Link>
        {mes !== hoje.slice(0, 7) && <Link href="/financeiro" className="ml-1 text-sm font-medium text-brand-600 dark:text-brand-300">Voltar para este mês</Link>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Recebido" valor={<Dinheiro v={brlCentavos(r.recebido)} />} detalhe="Do que vence no mês" icon={<ArrowDownCircle size={18} />} tom="emerald" />
        <StatCard label="A receber" valor={<Dinheiro v={brlCentavos(r.aReceber)} />} detalhe="Ainda no prazo" icon={<PiggyBank size={18} />} tom="brand" />
        <StatCard
          label="Em atraso"
          valor={<Dinheiro v={brlCentavos(r.atrasado + atrasadoAntes.atrasado)} />}
          detalhe={qtdAtrasado === 0 ? "Ninguém devendo" : `${qtdAtrasado} ${qtdAtrasado === 1 ? "cobrança" : "cobranças"}, com meses anteriores`}
          icon={<AlertCircle size={18} />}
          tom="rose"
        />
        <StatCard label="Resultado previsto" valor={<Dinheiro v={brlCentavos(r.resultado)} />} detalhe={`${brlCentavos(r.pago + r.aPagar)} em despesas`} icon={<ArrowUpCircle size={18} />} />
      </div>

      {r.qtdPermuta > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 rounded-lg border border-zinc-200 bg-[#fffdfa] px-4 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900">
          <span className="font-medium">Permutas no mês:</span>
          {r.permutaReceita > 0 && <span>{brlCentavos(r.permutaReceita)} em serviços recebidos</span>}
          {r.permutaReceita > 0 && r.permutaDespesa > 0 && <span className="text-zinc-400">·</span>}
          {r.permutaDespesa > 0 && <span>{brlCentavos(r.permutaDespesa)} pagos com serviço</span>}
          <span className="text-xs text-zinc-500">(valores equivalentes, fora dos totais acima)</span>
        </p>
      )}

      {pendentes.length > 0 && (
        <MensalidadesPendentes mes={mes} nomeMes={nomeDoMes(mes)} total={brlCentavos(pendentes.reduce((s, p) => s + p.valorCentavos, 0))} clientes={pendentes.map((p) => p.empresa)} />
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <NovaVisita><NovoLancamento key={mes} clientes={opcoes} vencimento={mes === hoje.slice(0, 7) ? hoje : `${mes}-01`} /></NovaVisita>
          {anteriores.length > 0 && (
            <Card>
              <CardHeader title="Em aberto de meses anteriores" sub="Continuam aqui até você marcar como pago ou excluir" />
              <Lancamentos lista={anteriores.map(vista)} clientes={opcoes} hoje={hoje} />
            </Card>
          )}
          <Card>
            <CardHeader title="Lançamentos do mês" sub="Pela data de vencimento" />
            <Lancamentos lista={doMes.map(vista)} clientes={opcoes} hoje={hoje} comFiltro />
          </Card>
        </div>
        <Card className="self-start">
          <CardHeader title="Receita por cliente" sub="Em dinheiro, lançada neste mês" />
          {fatias.length === 0 ? <Empty>Nenhuma receita lançada.</Empty> : (
            <div className="p-5"><Donut partes={fatias.map(([label, valor], i) => ({ label, valor, cor: PALETA[i] }))} /></div>
          )}
        </Card>
      </div>
    </>
  );
}
