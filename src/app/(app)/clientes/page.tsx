import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { Badge, Card, ClienteLogo, LinkButton, PageHeader } from "@/components/ui";
import { FiltrosClientes } from "@/components/clientes/filtros";
import { obterContexto } from "@/server/contexto";
import { listarClientes } from "@/server/clientes";
import { pode } from "@/lib/permissions";
import { organizacao as planoDemo } from "@/lib/mock";
import { brlCentavos, CANAL_LABEL } from "@/lib/utils";

const COR_STATUS = { ativo: "emerald", pausado: "amber", inativo: "zinc" } as const;
const NOME_CANAL: Record<string, string> = { ...CANAL_LABEL, youtube: "YouTube" };

export default async function ClientesPage({ searchParams }: PageProps<"/clientes">) {
  const ctx = await obterContexto();
  const sp = await searchParams;
  const busca = typeof sp.busca === "string" ? sp.busca : "";
  const status = typeof sp.status === "string" ? sp.status : "";

  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [lista, todos] = await Promise.all([
    listarClientes(ator, { busca, status }),
    busca || status ? listarClientes(ator) : null,
  ]);
  const total = (todos ?? lista).length;
  const limite = planoDemo.limites.clientes;
  const podeCriar = pode(ctx.papel, "cliente", "create") && total < limite;

  return (
    <>
      <PageHeader
        title="Clientes"
        sub={`${total} de ${limite} clientes do plano ${planoDemo.plano}`}
        actions={
          podeCriar ? (
            <LinkButton href="/clientes/novo">
              <Plus size={16} /> Novo cliente
            </LinkButton>
          ) : undefined
        }
      />

      <FiltrosClientes busca={busca} status={status} />

      {total === 0 ? (
        <Card className="flex flex-col items-center px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-vinho dark:bg-brand-900/40 dark:text-brand-200">
            <Users size={22} />
          </span>
          <h2 className="mt-4 font-semibold">Nenhum cliente ainda</h2>
          <p className="mt-1 max-w-sm text-sm text-zinc-500">
            Cadastre o primeiro cliente com o briefing, os canais e o valor do contrato. Ele será a base do calendário e das aprovações.
          </p>
          {podeCriar && (
            <LinkButton href="/clientes/novo" className="mt-5">
              <Plus size={16} /> Cadastrar cliente
            </LinkButton>
          )}
        </Card>
      ) : lista.length === 0 ? (
        <p className="py-10 text-center text-sm text-zinc-500">Nenhum cliente encontrado com esses filtros.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lista.map((c) => (
            <Link key={c.id} href={`/clientes/${c.id}`}>
              <Card className="h-full p-5 transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-700">
                <div className="flex items-start gap-3">
                  <ClienteLogo nome={c.empresa} cor={c.cor} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{c.empresa}</p>
                    <p className="truncate text-xs text-zinc-500">
                      {[c.segmento, c.responsavel].filter(Boolean).join(" · ") || "Sem segmento"}
                    </p>
                  </div>
                  <Badge cor={COR_STATUS[c.status]}>{c.status}</Badge>
                </div>
                <div className="mt-4 flex min-h-6 flex-wrap gap-1.5">
                  {c.canais.map((k) => (
                    <span key={k} className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {NOME_CANAL[k] ?? k}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex justify-between border-t border-zinc-100 pt-4 text-sm dark:border-zinc-800">
                  <span className="text-zinc-500">{c.servicos.length} serviço(s)</span>
                  <span className="font-semibold tabular-nums">
                    {brlCentavos(c.valorMensalCentavos)}
                    {c.vencimentoDia && <span className="ml-1 text-xs font-normal text-zinc-500">· dia {c.vencimentoDia}</span>}
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
