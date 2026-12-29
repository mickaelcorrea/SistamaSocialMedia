import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { ClienteForm } from "@/components/clientes/cliente-form";
import { NovaVisita } from "@/components/nova-visita";
import { obterContexto } from "@/server/contexto";
import { obterCliente } from "@/server/clientes";
import { pode } from "@/lib/permissions";

export default async function EditarClientePage({ params }: PageProps<"/clientes/[id]/editar">) {
  const { id } = await params;
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "cliente", "update")) redirect(`/clientes/${id}`);
  const c = await obterCliente({ organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel }, id);
  if (!c) notFound();

  return (
    <>
      <Link href={`/clientes/${c.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
        <ArrowLeft size={16} /> {c.empresa}
      </Link>
      <PageHeader title={`Editar ${c.empresa}`} />
      <NovaVisita>
        <ClienteForm
          id={c.id}
          valores={{
            empresa: c.empresa,
            responsavel: c.responsavel,
            segmento: c.segmento,
            email: c.email,
            whatsapp: c.whatsapp,
            instagram: c.instagram,
            status: c.status,
            inicio: c.inicio ?? "",
            vencimentoDia: c.vencimentoDia ? String(c.vencimentoDia) : "",
            valorMensal: c.valorMensalCentavos ? (c.valorMensalCentavos / 100).toFixed(2).replace(".", ",") : "",
            servicos: c.servicos,
            canais: c.canais,
            paleta: c.paleta,
            briefing: { beneficios: "", cuidados: "", evitar: "", ...c.briefing },
            permuta: c.permuta,
            permutaDescricao: c.permutaDescricao,
          }}
        />
      </NovaVisita>
    </>
  );
}
