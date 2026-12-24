import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, Building2, HardDrive, TrendingUp, Users, Activity } from "lucide-react";
import { BarChart } from "@/components/charts";
import { Badge, Card, CardHeader, Empty, PageHeader, StatCard } from "@/components/ui";
import { hojeSP } from "@/lib/conteudo-ui";
import { nomeDoPlano, situacaoDoPlano, valorMensal } from "@/lib/planos";
import { brlCentavos, dataCurta, espaco } from "@/lib/utils";
import { obterContexto } from "@/server/contexto";
import { agenciasDoPainel, diaSP, ehDono, novasPorMes } from "@/server/dono";

const dia = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" });

export default async function AdminPage() {
  const ctx = await obterContexto();
  if (!ehDono(ctx.usuario.email)) notFound();

  const hojeISO = hojeSP();
  const agencias = (await agenciasDoPainel()).map((a) => ({ ...a, situacao: situacaoDoPlano(a.assinatura, diaSP(a.desde), hojeISO) }));
  const hoje = new Date();
  const corte = hoje.getTime() - 30 * 24 * 60 * 60 * 1000;
  const ativas = agencias.filter((a) => a.ultimoAcesso && a.ultimoAcesso.getTime() >= corte).length;
  const novas = novasPorMes(agencias.map((a) => a.desde), hoje);
  const soma = (campo: "clientes" | "pessoas" | "bytes") => agencias.reduce((s, a) => s + a[campo], 0);
  const pagantes = agencias.filter((a) => a.situacao.id === "em_dia" || a.situacao.id === "vencendo");
  const porMes = pagantes.reduce((s, a) => s + valorMensal(a.assinatura!), 0);
  const aCobrar = agencias.filter((a) => ["vencido", "aguardando", "teste_fim"].includes(a.situacao.id));
  const noMes = novas[novas.length - 1].valor;

  return (
    <>
      <PageHeader title="Painel do dono" sub="Todas as agências que usam o Pauta" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Receita por mês" valor={brlCentavos(porMes)} detalhe={`${pagantes.length} ${pagantes.length === 1 ? "agência pagando" : "agências pagando"} (anual dividido por 12)`} icon={<TrendingUp size={18} />} tom="emerald" />
        <StatCard label="Para cobrar" valor={aCobrar.length} detalhe="vencidas, sem pagar ou com teste terminado" icon={<AlertCircle size={18} />} tom={aCobrar.length ? "rose" : "zinc"} />
        <StatCard label="Agências" valor={agencias.length} detalhe={`${noMes} ${noMes === 1 ? "nova" : "novas"} neste mês`} icon={<Building2 size={18} />} tom="brand" />
        <StatCard label="Usaram nos últimos 30 dias" valor={ativas} detalhe={`de ${agencias.length} no total`} icon={<Activity size={18} />} />
        <StatCard label="Clientes das agências" valor={soma("clientes")} detalhe={`${soma("pessoas")} pessoas nas equipes`} icon={<Users size={18} />} />
        <StatCard label="Espaço usado" valor={espaco(soma("bytes"))} detalhe="fotos, vídeos e arquivos" icon={<HardDrive size={18} />} />
      </div>

      <div className="mt-6 grid gap-6">
        <Card className="min-w-0">
          <CardHeader title="Agências" sub="Abra uma agência para definir o plano e registrar pagamentos" />
          {agencias.length === 0 ? (
            <Empty>Nenhuma agência cadastrada ainda.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-sm">
                <thead className="text-left text-xs text-zinc-500">
                  <tr className="border-b border-zinc-100 dark:border-zinc-800">
                    <th className="px-5 py-2 font-medium">Agência</th>
                    <th className="px-5 py-2 font-medium">Plano</th>
                    <th className="px-5 py-2 font-medium">Situação</th>
                    <th className="px-5 py-2 font-medium">Desde</th>
                    <th className="px-5 py-2 font-medium">Último acesso</th>
                    <th className="px-5 py-2 text-right font-medium">Pessoas</th>
                    <th className="px-5 py-2 text-right font-medium">Clientes</th>
                    <th className="px-5 py-2 text-right font-medium">Conteúdos</th>
                    <th className="px-5 py-2 text-right font-medium">Espaço</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {agencias.map((a) => (
                    <tr key={a.id}>
                      <td className="px-5 py-3">
                        <Link href={`/admin/${a.id}`} className="font-medium text-vinho underline underline-offset-2 dark:text-brand-300">{a.nome}</Link>
                        <span className="block text-xs text-zinc-500">{a.dono ? `${a.dono.nome} · ${a.dono.email}` : "Sem proprietário"}</span>
                      </td>
                      <td className="px-5 py-3">
                        {a.assinatura ? nomeDoPlano(a.assinatura.plano) : "Sem plano"}
                        {a.assinatura && <span className="block text-xs text-zinc-500">{brlCentavos(a.assinatura.valorCentavos)}{a.assinatura.ciclo === "anual" ? "/ano" : "/mês"}</span>}
                      </td>
                      <td className="px-5 py-3">
                        <Badge cor={a.situacao.cor}>{a.situacao.label}</Badge>
                        {a.assinatura?.pagoAte && !a.assinatura.cancelada && <span className="mt-1 block text-xs text-zinc-500">até {dataCurta(a.assinatura.pagoAte)}</span>}
                      </td>
                      <td className="px-5 py-3 text-zinc-500">{dia.format(a.desde)}</td>
                      <td className="px-5 py-3 text-zinc-500">{a.ultimoAcesso ? dia.format(a.ultimoAcesso) : "Sem registro"}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{a.pessoas}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{a.clientes}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{a.conteudos}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{espaco(a.bytes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card>
          <CardHeader title="Agências novas por mês" sub="Últimos 6 meses" />
          <div className="p-5"><BarChart dados={novas} /></div>
        </Card>
      </div>
    </>
  );
}
