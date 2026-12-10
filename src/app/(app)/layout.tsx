import { Suspense } from "react";
import { AppShell } from "@/components/shell";
import { obterContexto } from "@/server/contexto";
import { contarClientes } from "@/server/clientes";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Carregando />}>
      <ShellComSessao>{children}</ShellComSessao>
    </Suspense>
  );
}

async function ShellComSessao({ children }: { children: React.ReactNode }) {
  const ctx = await obterContexto();
  const totalClientes = await contarClientes(ctx.organizacao.id);
  return (
    <AppShell
      usuario={{ nome: ctx.usuario.nome, email: ctx.usuario.email, organizacao: ctx.organizacao.nome, papel: ctx.papel, totalClientes }}
    >
      {children}
    </AppShell>
  );
}

function Carregando() {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-[#fffdfa] lg:block dark:border-zinc-800 dark:bg-zinc-900" />
      <div className="flex-1 p-8">
        <div className="h-28 animate-pulse rounded-2xl bg-vinho/80" />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
          ))}
        </div>
      </div>
    </div>
  );
}
