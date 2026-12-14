import { NovaVisita } from "@/components/nova-visita";
import { BotaoPdf } from "@/components/propostas/responder";
import { EditorRelatorio, EscolherRelatorio } from "@/components/relatorios/editor";
import { FolhaRelatorio } from "@/components/relatorios/folha";
import { Card, Empty, PageHeader } from "@/components/ui";
import { hojeSP } from "@/lib/conteudo-ui";
import { mesValido, somaMeses } from "@/lib/financeiro";
import { pode } from "@/lib/permissions";
import { listarClientes } from "@/server/clientes";
import { obterContexto } from "@/server/contexto";
import { obterRelatorio } from "@/server/relatorios";

export default async function RelatoriosPage({ searchParams }: PageProps<"/relatorios">) {
  const ctx = await obterContexto();
  const sp = await searchParams;
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const podeVer = pode(ctx.papel, "relatorio", "read");
  const clientes = podeVer ? await listarClientes(ator) : [];
  const este = hojeSP().slice(0, 7);
  const meses = Array.from({ length: 13 }, (_, i) => somaMeses(este, -i));
  // O relatório costuma ser do mês que acabou de fechar
  const mes = typeof sp.mes === "string" && mesValido(sp.mes) && sp.mes <= este ? sp.mes : meses[1];
  if (!meses.includes(mes)) meses.push(mes);
  const cliente = clientes.find((c) => c.id === sp.cliente) ?? clientes.find((c) => c.status === "ativo") ?? clientes[0];
  const r = cliente && (await obterRelatorio(ator, cliente.id, mes));

  return (
    <>
      <div className="print:hidden"><PageHeader title="Relatórios" sub="Resultados do mês de cada cliente, em link ou PDF" /></div>
      {!r ? (
        <Card><Empty>{podeVer ? "Cadastre um cliente para montar o primeiro relatório." : "O seu acesso não inclui os relatórios da agência."}</Empty></Card>
      ) : (
        <>
          <EscolherRelatorio clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa }))} clienteId={cliente.id} mes={mes} meses={meses} />
          <div className="grid gap-6 xl:grid-cols-3 print:block">
            {pode(ctx.papel, "relatorio", "update") && (
              <NovaVisita><EditorRelatorio key={`${cliente.id}${mes}`} clienteId={cliente.id} mes={mes} numeros={r.atual} analise={r.analise} /></NovaVisita>
            )}
            <div className="min-w-0 space-y-4 xl:col-span-2">
              <FolhaRelatorio r={r} />
              <div className="flex justify-center print:hidden"><BotaoPdf /></div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
