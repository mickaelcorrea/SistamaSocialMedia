import Link from "next/link";
import { Users, Layers, Clock, AlertTriangle, Wallet, Plus, CalendarDays, MessageSquareWarning } from "lucide-react";
import { Card, CardHeader, PageHeader, StatCard, ClienteLogo, LinkButton, Badge, Empty } from "@/components/ui";
import { obterContexto } from "@/server/contexto";
import { listarClientes } from "@/server/clientes";
import { listarConteudos } from "@/server/conteudos";
import { contratosVencendo } from "@/server/contratos";
import { diasParaAvisar, textoDoPrazo } from "@/lib/contrato";
import { pode } from "@/lib/permissions";
import { STATUS_INFO, NOME_CANAL, hojeSP, infoStatus } from "@/lib/conteudo-ui";
import { brlCentavos, dataCurta, parseData, diaDaSemana, MESES_LONGOS } from "@/lib/utils";

const DIAS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const EM_PRODUCAO = ["ideia", "planejamento", "producao", "revisao"];

function saudacao() {
  const hora = Number(new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export default async function DashboardPage() {
  const ctx = await obterContexto();
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [clientes, conteudos, vencendo] = await Promise.all([listarClientes(ator), listarConteudos(ator), contratosVencendo(ator)]);

  const hoje = hojeSP();
  const { m, d } = parseData(hoje);
  const mes = hoje.slice(0, 7);

  const ativos = clientes.filter((c) => c.status === "ativo");
  const pausados = clientes.filter((c) => c.status === "pausado").length;
  const mensalidades = ativos.reduce((s, c) => s + c.valorMensalCentavos, 0);

  const doMes = conteudos.filter((c) => c.data?.startsWith(mes));
  const publicados = doMes.filter((c) => c.status === "publicado").length;
  const emProducao = doMes.filter((c) => EM_PRODUCAO.includes(c.status)).length;
  const aguardando = conteudos.filter((c) => c.status === "aguardando");
  const alteracoes = conteudos.filter((c) => c.status === "alteracao");
  const atrasados = conteudos.filter((c) => c.data && c.data < hoje && c.status !== "publicado");
  // A lista já vem ordenada por data e horário
  const proximas = conteudos.filter((c) => c.data && c.data >= hoje && c.status !== "publicado").slice(0, 6);

  const etapas = STATUS_INFO.map((s) => ({ ...s, total: conteudos.filter((c) => c.status === s.id).length }));
  const maior = Math.max(1, ...etapas.map((e) => e.total));
  const podeCriar = pode(ctx.papel, "conteudo", "create") && clientes.length > 0;

  return (
    <>
      <PageHeader
        title={`${saudacao()}, ${ctx.usuario.nome.split(" ")[0]} 👋`}
        sub={`${DIAS[diaDaSemana(hoje)]}, ${d} de ${MESES_LONGOS[m - 1]} · aqui está o resumo da sua operação`}
        actions={
          <>
            <LinkButton href="/calendario" variant="secondary">
              <CalendarDays size={16} /> Calendário
            </LinkButton>
            {podeCriar && (
              <LinkButton href="/conteudos/novo">
                <Plus size={16} /> Novo conteúdo
              </LinkButton>
            )}
          </>
        }
      />

      {clientes.length === 0 && pode(ctx.papel, "cliente", "create") && (
        <Card className="mb-6 p-6">
          <h2 className="font-semibold">Comece por aqui</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Cadastre o primeiro cliente, com o briefing.</li>
            <li>Crie os conteúdos dele e organize no calendário.</li>
            <li>Gere o link de aprovação e mande para o cliente.</li>
          </ol>
          <LinkButton href="/clientes/novo" className="mt-4">
            <Plus size={16} /> Cadastrar cliente
          </LinkButton>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Clientes ativos"
          valor={ativos.length}
          detalhe={`${plural(pausados, "pausado", "pausados")} · ${plural(clientes.length - ativos.length - pausados, "inativo", "inativos")}`}
          icon={<Users size={18} />}
          tom="brand"
        />
        <StatCard
          label="Conteúdos do mês"
          valor={doMes.length}
          detalhe={`${plural(publicados, "publicado", "publicados")} · ${emProducao} em produção`}
          icon={<Layers size={18} />}
        />
        <StatCard
          label="Aguardando aprovação"
          valor={aguardando.length}
          detalhe={`${alteracoes.length} com alteração solicitada`}
          icon={<Clock size={18} />}
          tom="amber"
        />
        <StatCard
          label="Mensalidades ativas"
          valor={brlCentavos(mensalidades)}
          detalhe="Soma dos contratos dos clientes ativos"
          icon={<Wallet size={18} />}
          tom="emerald"
        />
      </div>

      {atrasados.length > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertTriangle size={18} className="shrink-0" />
          <span>
            <strong>{plural(atrasados.length, "conteúdo passou da data", "conteúdos passaram da data")}:</strong>{" "}
            {atrasados.slice(0, 3).map((a) => `${a.titulo} (${a.clienteNome})`).join(", ")}
            {atrasados.length > 3 && ` e mais ${atrasados.length - 3}`}
          </span>
          <Link href="/conteudos" className="ml-auto font-medium underline">
            Ver
          </Link>
        </div>
      )}

      {vencendo.length > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertTriangle size={18} className="shrink-0" />
          <span>
            <strong>{plural(vencendo.length, "contrato para renovar", "contratos para renovar")}:</strong>{" "}
            {vencendo.slice(0, 3).map((c) => `${c.empresa} (${textoDoPrazo(diasParaAvisar(c, hoje) ?? 0).toLowerCase()})`).join(", ")}
            {vencendo.length > 3 && ` e mais ${vencendo.length - 3}`}
          </span>
          <Link href="/contratos" className="ml-auto font-medium underline">
            Ver
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Próximas publicações"
            sub="Ordenadas por data e horário"
            action={<Link href="/calendario" className="text-xs font-medium text-brand-600 dark:text-brand-300">Ver calendário</Link>}
          />
          {proximas.length === 0 ? (
            <Empty>Nenhum conteúdo com data marcada daqui para a frente.</Empty>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {proximas.map((c) => {
                const [dia, nomeMes] = dataCurta(c.data!).split(" ");
                const s = infoStatus(c.status);
                return (
                  <li key={c.id}>
                    <Link href={`/conteudos/${c.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                      <div className="w-14 text-center">
                        <p className="text-xs uppercase text-zinc-400">{nomeMes}</p>
                        <p className="text-lg font-semibold leading-none">{dia}</p>
                      </div>
                      <ClienteLogo nome={c.clienteNome} cor={c.clienteCor} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{c.titulo}</p>
                        <p className="text-xs text-zinc-500">
                          {[c.clienteNome, c.formato, NOME_CANAL[c.canal] ?? c.canal, c.hora].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <Badge cor={s.cor}>{s.label}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Pedidos de alteração" sub="O cliente respondeu e espera ajuste" />
          {alteracoes.length === 0 ? (
            <Empty>Nenhuma alteração pendente.</Empty>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {alteracoes.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link href={`/conteudos/${c.id}`} className="flex items-start gap-3 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <MessageSquareWarning size={18} className="mt-0.5 shrink-0 text-rose-500" />
                    <div className="min-w-0">
                      <p className="truncate text-sm">{c.titulo}</p>
                      <p className="mt-0.5 text-xs text-zinc-500">{c.clienteNome}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="Conteúdos por etapa" sub="Todos os clientes" action={<Link href="/conteudos" className="text-xs font-medium text-brand-600 dark:text-brand-300">Abrir produção</Link>} />
          <ul className="grid gap-x-10 gap-y-3 p-5 md:grid-cols-2">
            {etapas.map((e) => (
              <li key={e.id} className="flex items-center gap-3 text-sm">
                <span className="w-44 shrink-0 text-zinc-600 dark:text-zinc-400">{e.label}</span>
                <div className="h-2 flex-1 rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div className="h-full rounded-full bg-vinho dark:bg-brand-400" style={{ width: `${(e.total / maior) * 100}%` }} />
                </div>
                <span className="w-6 text-right tabular-nums">{e.total}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
