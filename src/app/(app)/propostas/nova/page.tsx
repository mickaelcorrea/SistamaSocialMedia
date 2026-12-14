import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { NovaVisita } from "@/components/nova-visita";
import { EditorProposta } from "@/components/propostas/editor";
import { PageHeader } from "@/components/ui";
import { hojeSP } from "@/lib/conteudo-ui";
import { pode } from "@/lib/permissions";
import { somaDias } from "@/lib/utils";
import { listarClientes } from "@/server/clientes";
import { obterContexto } from "@/server/contexto";
import { listarServicos } from "@/server/propostas";

export default async function NovaPropostaPage() {
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "proposta", "create")) redirect("/propostas");
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [clientes, servicos] = await Promise.all([listarClientes(ator), listarServicos(ator)]);
  return (
    <>
      <Link href="/propostas" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft size={16} /> Propostas</Link>
      <PageHeader title="Nova proposta" sub="Você pode salvar e terminar depois" />
      <NovaVisita>
        <EditorProposta
          id={null}
          clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa }))}
          servicos={servicos}
          valores={{
            clienteId: "", empresa: "", contato: "", whatsapp: "", titulo: "Gestão de redes sociais", descricao: "",
            condicoes: "Pagamento mensal, com vencimento no dia 10.", validade: somaDias(hojeSP(), 15), itens: [],
          }}
        />
      </NovaVisita>
    </>
  );
}
