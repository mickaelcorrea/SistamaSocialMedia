import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EditorContrato, type ValoresContrato } from "@/components/contratos/editor";
import { NovaVisita } from "@/components/nova-visita";
import { Card, Empty, PageHeader } from "@/components/ui";
import { hojeSP } from "@/lib/conteudo-ui";
import { fimDoPrazo, prazoDe } from "@/lib/contrato";
import { somaDias } from "@/lib/utils";
import { pode } from "@/lib/permissions";
import { listarClientes } from "@/server/clientes";
import { obterContexto } from "@/server/contexto";
import { obterContrato } from "@/server/contratos";


export default async function NovoContratoPage({ searchParams }: PageProps<"/contratos/novo">) {
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "contrato", "create")) redirect("/contratos");
  const sp = await searchParams;
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [clientes, anterior] = await Promise.all([listarClientes(ator), typeof sp.de === "string" ? obterContrato(ator, sp.de) : null]);
  const hoje = hojeSP();
  const inicio = anterior?.fim && anterior.fim >= hoje ? somaDias(anterior.fim, 1) : hoje;
  const escolhido = clientes.find((c) => c.id === (anterior?.clienteId ?? sp.cliente));
  const valores: ValoresContrato = {
    clienteId: escolhido?.id ?? "",
    titulo: anterior?.titulo ?? "Prestação de serviços de redes sociais",
    inicio,
    // Na renovação repete a duração do contrato anterior; senão, 12 meses
    fim: fimDoPrazo(inicio, Number(anterior?.fim ? prazoDe(anterior.inicio, anterior.fim) : 12) || 12),
    valorCentavos: escolhido?.valorMensalCentavos ?? 0,
    // Na renovação o texto volta ao modelo, porque o antigo traz as datas e o valor que venceram
    texto: "",
  };

  return (
    <>
      <Link href="/contratos" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft size={16} /> Contratos</Link>
      <PageHeader title={anterior ? `Renovar contrato de ${anterior.empresa}` : "Novo contrato"} sub="O texto é montado com os dados do cliente e você ajusta o que quiser" />
      {clientes.length === 0 ? <Card><Empty>Cadastre um cliente antes de criar o contrato.</Empty></Card> : (
        <NovaVisita>
          <EditorContrato
            key={`${sp.de ?? ""}${sp.cliente ?? ""}`}
            id={null}
            agencia={ctx.organizacao.nome}
            documentoAgencia={ctx.organizacao.documento}
            valores={valores}
            clientes={clientes.map((c) => ({ id: c.id, empresa: c.empresa, responsavel: c.responsavel, valorCentavos: c.valorMensalCentavos, dia: c.vencimentoDia, servicos: c.servicos }))}
          />
        </NovaVisita>
      )}
    </>
  );
}
