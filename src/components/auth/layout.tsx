import type { ReactNode } from "react";
import { CalendarDays, CheckCircle2, Users } from "lucide-react";
import { Logo } from "@/components/shell";

export function AuthLayout({ titulo, sub, children }: { titulo: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-16">
        <Logo />
        <h1 className="mt-10 text-2xl font-semibold tracking-tight">{titulo}</h1>
        {sub && <div className="mt-1 text-sm text-zinc-500">{sub}</div>}
        <div className="mt-8 w-full max-w-sm">{children}</div>
      </div>
      <div className="banner hidden flex-col justify-end gap-6 bg-gradient-to-br from-vinho via-vinho-escuro to-[#2e0f14] p-16 text-creme lg:flex">
        <p className="max-w-md text-3xl font-semibold leading-tight">
          Planejamento, aprovação e relatórios dos seus clientes num só lugar.
        </p>
        <ul className="space-y-3 text-sm text-areia">
          <li className="flex items-center gap-3"><CalendarDays size={18} /> Calendário editorial de todos os clientes</li>
          <li className="flex items-center gap-3"><CheckCircle2 size={18} /> Aprovação por link, sem o cliente criar conta</li>
          <li className="flex items-center gap-3"><Users size={18} /> Equipe com permissões por papel</li>
        </ul>
      </div>
    </div>
  );
}

export function Alerta({ tipo = "erro", children }: { tipo?: "erro" | "ok"; children: ReactNode }) {
  return (
    <p
      role={tipo === "erro" ? "alert" : "status"}
      className={
        tipo === "erro"
          ? "rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
          : "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
      }
    >
      {children}
    </p>
  );
}
