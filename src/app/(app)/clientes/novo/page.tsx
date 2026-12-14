import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { ClienteForm } from "@/components/clientes/cliente-form";
import { NovaVisita } from "@/components/nova-visita";
import { obterContexto } from "@/server/contexto";
import { pode } from "@/lib/permissions";

export default async function NovoClientePage() {
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "cliente", "create")) redirect("/clientes");
  return (
    <>
      <Link href="/clientes" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
        <ArrowLeft size={16} /> Clientes
      </Link>
      <PageHeader title="Novo cliente" sub="Só a empresa é obrigatória. O resto pode ser preenchido depois." />
      <NovaVisita>
        <ClienteForm />
      </NovaVisita>
    </>
  );
}
