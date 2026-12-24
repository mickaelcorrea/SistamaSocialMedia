import Link from "next/link";
import { notFound } from "next/navigation";
import { ExcluirAgencia, FormPagamento, FormPlano, Pagamentos } from "@/components/assinatura";
import { Badge, PageHeader } from "@/components/ui";
import { hojeSP } from "@/lib/conteudo-ui";
import { proximoVencimento, situacaoDoPlano } from "@/lib/planos";
import { dataLonga } from "@/lib/utils";
import { assinaturaDe, pagamentosDe } from "@/server/assinaturas";
import { exigirDono } from "@/server/contexto";
import { agenciaDoPainel, diaSP } from "@/server/dono";

export default async function AgenciaPage({ params }: PageProps<"/admin/[id]">) {
  await exigirDono();
  const agencia = await agenciaDoPainel((await params).id);
  if (!agencia) notFound();
  const [assinatura, pagamentos] = await Promise.all([assinaturaDe(agencia.id), pagamentosDe(agencia.id)]);
  const hoje = hojeSP();
  const situacao = situacaoDoPlano(assinatura, diaSP(agencia.desde), hoje);

  return (
    <>
      <Link href="/admin" className="mb-3 inline-block text-sm text-zinc-500">Todas as agências</Link>
      <PageHeader title={agencia.nome} sub={agencia.dono ? `${agencia.dono.nome} · ${agencia.dono.email}` : "Sem proprietário"} />
      <p className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        <Badge cor={situacao.cor}>{situacao.label}</Badge>
        {assinatura?.pagoAte && <span className="text-zinc-500">Pago até {dataLonga(assinatura.pagoAte)}</span>}
      </p>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <FormPlano id={agencia.id} atual={assinatura} />
        {assinatura && !assinatura.cancelada && assinatura.valorCentavos > 0 && (
          <FormPagamento
            key={`${assinatura.pagoAte}-${assinatura.valorCentavos}-${assinatura.ciclo}`}
            id={agencia.id} valorCentavos={assinatura.valorCentavos} hoje={hoje} ate={proximoVencimento(assinatura.pagoAte, assinatura.ciclo, hoje)}
          />
        )}
        {pagamentos.length > 0 && <Pagamentos id={agencia.id} lista={pagamentos.map(({ id, valorCentavos, pagoEm, ate }) => ({ id, valorCentavos, pagoEm, ate }))} />}
        {pagamentos.length === 0 && <ExcluirAgencia id={agencia.id} nome={agencia.nome} />}
      </div>
    </>
  );
}
