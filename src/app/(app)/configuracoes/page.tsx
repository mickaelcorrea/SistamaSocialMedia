import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { DadosDaAgencia, MinhaConta } from "@/components/configuracoes";
import { NovaVisita } from "@/components/nova-visita";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { PAPEL_LABEL, pode, type Papel } from "@/lib/permissions";
import { usoDaAgencia } from "@/server/agencia";
import { obterContexto } from "@/server/contexto";

const PAPEIS = Object.keys(PAPEL_LABEL) as Papel[];
// Lido das regras de verdade, para a tabela nunca prometer um acesso diferente
const ACESSOS: [string, (p: Papel) => boolean][] = [
  ["Ver clientes e conteúdos", (p) => pode(p, "cliente", "read") && pode(p, "conteudo", "read")],
  ["Cadastrar clientes", (p) => pode(p, "cliente", "create")],
  ["Excluir clientes", (p) => pode(p, "cliente", "delete")],
  ["Criar conteúdos", (p) => pode(p, "conteudo", "create")],
  ["Enviar para aprovação", (p) => pode(p, "link", "create")],
  ["Tarefas", (p) => pode(p, "tarefa", "create")],
  ["Enviar arquivos", (p) => pode(p, "arquivo", "create")],
  ["Relatórios", (p) => pode(p, "relatorio", "update")],
  ["Propostas e contratos", (p) => pode(p, "proposta", "create") && pode(p, "contrato", "create")],
  ["Financeiro", (p) => pode(p, "financeiro", "read")],
  ["Convidar pessoas", (p) => pode(p, "invitation", "create")],
  ["Mudar os dados da agência", (p) => pode(p, "organization", "update")],
];

function espaco(bytes: number) {
  const mb = bytes / 1024 ** 2;
  return mb >= 1024 ? `${(mb / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB` : `${mb.toLocaleString("pt-BR", { maximumFractionDigits: mb < 10 ? 1 : 0 })} MB`;
}

export default async function ConfiguracoesPage() {
  const ctx = await obterContexto();
  const gerencia = pode(ctx.papel, "organization", "update");
  const uso = gerencia ? await usoDaAgencia({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel }) : null;

  return (
    <>
      <PageHeader title="Configurações" sub={gerencia ? "Dados da agência e da sua conta" : "Dados da sua conta"} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <NovaVisita>
            {gerencia && <DadosDaAgencia nome={ctx.organizacao.nome} documento={ctx.organizacao.documento} />}
            <MinhaConta nome={ctx.usuario.nome} email={ctx.usuario.email} />
          </NovaVisita>
        </div>
        <div className="min-w-0 space-y-6">
          {uso && (
            <Card>
              <CardHeader title="Uso da agência" />
              <dl className="grid grid-cols-3 gap-3 p-5 text-center">
                {([["Clientes", uso.clientes], ["Pessoas", uso.pessoas], ["Arquivos", espaco(uso.bytes)]] as const).map(([l, v]) => (
                  <div key={l}><dd className="text-xl font-semibold tabular-nums">{v}</dd><dt className="text-xs text-zinc-500">{l}</dt></div>
                ))}
              </dl>
            </Card>
          )}
          <Card>
            <CardHeader title="O que cada papel pode fazer" sub="Para mudar o papel de alguém ou convidar, use a tela Equipe" action={<Link href="/equipe" className="text-sm font-medium text-brand-600 dark:text-brand-300">Equipe</Link>} />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-100 text-left text-xs text-zinc-500 dark:border-zinc-800">
                    <th className="px-4 py-2 font-medium">Acesso</th>
                    {PAPEIS.map((p) => <th key={p} className="px-2 py-2 text-center font-medium">{PAPEL_LABEL[p]}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {ACESSOS.map(([nome, tem]) => (
                    <tr key={nome}>
                      <td className="px-4 py-2.5">{nome}</td>
                      {PAPEIS.map((p) => (
                        <td key={p} className="px-2 py-2.5">
                          {tem(p) ? <Check size={16} aria-label="Sim" className="mx-auto text-emerald-600" /> : <Minus size={16} aria-label="Não" className="mx-auto text-zinc-300 dark:text-zinc-600" />}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
