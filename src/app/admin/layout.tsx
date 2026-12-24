import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import { Sair } from "@/components/sair";
import { Logo, ThemeToggle } from "@/components/shell";
import { Badge } from "@/components/ui";
import { exigirDono } from "@/server/contexto";

async function Atalhos() {
  const { temAgencia } = await exigirDono();
  const link = "inline-flex items-center gap-1 p-2 text-sm text-zinc-500";
  return (
    <>
      {temAgencia && <Link href="/dashboard" className={link}><ArrowLeft size={14} /> Agência</Link>}
      <Link href="/admin/conta" className={link}><UserRound size={14} /> Conta</Link>
      <Sair />
    </>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-creme/85 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Logo />
          <Badge cor="rose">Dono</Badge>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Suspense><Atalhos /></Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Suspense fallback={<div className="h-28 animate-pulse rounded-2xl bg-vinho/80" />}>{children}</Suspense>
      </main>
    </div>
  );
}
