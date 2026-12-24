import Link from "next/link";
import { MinhaConta } from "@/components/configuracoes";
import { NovaVisita } from "@/components/nova-visita";
import { PageHeader } from "@/components/ui";
import { exigirDono } from "@/server/contexto";

export default async function ContaDoDonoPage() {
  const { usuario } = await exigirDono();
  return (
    <>
      <Link href="/admin" className="mb-3 inline-block text-sm text-zinc-500">Todas as agências</Link>
      <PageHeader title="Sua conta" sub="Nome e senha do acesso do dono" />
      <div className="grid items-start gap-6 xl:grid-cols-2"><NovaVisita><MinhaConta nome={usuario.nome} email={usuario.email} /></NovaVisita></div>
    </>
  );
}
