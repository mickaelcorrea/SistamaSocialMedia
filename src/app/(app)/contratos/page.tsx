import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Card, ClienteLogo, Empty, LinkButton, PageHeader } from "@/components/ui";
import { hojeSP } from "@/lib/conteudo-ui";
import { diasParaAvisar, ROTULO, textoDoPrazo } from "@/lib/contrato";
import { pode } from "@/lib/permissions";
import { brlCentavos, dataLonga } from "@/lib/utils";
import { obterContexto } from "@/server/contexto";
import { listarContratos } from "@/server/contratos";

export default async function ContratosPage() {
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "contrato", "read")) {
    return (
      <>
        <PageHeader title="Contratos" />
        <Card><Empty>O seu acesso não inclui os contratos da agência.</Empty></Card>
      </>
    );
  }
  const lista = await listarContratos({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel });
  const hoje = hojeSP();
  const vigor = lista.filter((c) => c.status === "assinado").length;
  const vencendo = lista.filter((c) => diasParaAvisar(c, hoje) !== null).length;

  return (
    <>
      <PageHeader
        title="Contratos"
        sub={lista.length ? `${vigor} em vigor${vencendo ? ` · ${vencendo} para renovar` : ""}` : "Monte a partir do cliente, envie por link e acompanhe os prazos"}
        actions={pode(ctx.papel, "contrato", "create") && <LinkButton href="/contratos/novo"><Plus size={16} /> Novo contrato</LinkButton>}
      />
      <Card>
        {lista.length === 0 ? <Empty>Nenhum contrato ainda.</Empty> : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {lista.map((c) => {
              const dias = diasParaAvisar(c, hoje);
              return (
                <li key={c.id}>
                  <Link href={`/contratos/${c.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <ClienteLogo nome={c.empresa} cor={c.cor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.empresa}</p>
                      <p className="truncate text-xs text-zinc-500">{c.titulo}</p>
                      <p className="text-xs text-zinc-500">{c.valorCentavos > 0 && `${brlCentavos(c.valorCentavos)}/mês · `}{c.fim ? `até ${dataLonga(c.fim)}` : "prazo indeterminado"}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge cor={ROTULO[c.status].cor}>{ROTULO[c.status].label}</Badge>
                      {dias !== null && <Badge cor={dias < 0 ? "rose" : "amber"}>{textoDoPrazo(dias)}</Badge>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
