import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn, COR_BADGE, statusInfo, CANAL_LABEL } from "@/lib/utils";
import type { StatusConteudo, Canal } from "@/lib/mock";

export function Card({ className, ...p }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-xl border border-zinc-200/80 bg-[#fffdfa] shadow-sm shadow-vinho-escuro/5 dark:border-zinc-800 dark:bg-zinc-900",
        className,
      )}
      {...p}
    />
  );
}

export function CardHeader({ title, action, sub }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-t-xl border-b border-zinc-200/70 bg-zinc-50 px-5 py-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="border-l-2 border-vinho pl-3 dark:border-brand-400">
        <h3 className="text-sm font-semibold text-vinho-escuro dark:text-zinc-100">{title}</h3>
        {sub && <p className="mt-0.5 text-xs text-zinc-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="banner relative mb-6 flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-vinho-escuro to-vinho px-6 py-6 text-creme shadow-lg shadow-vinho-escuro/20 sm:px-8 sm:py-7">
      <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-areia/10" />
      <div className="pointer-events-none absolute -bottom-28 right-40 h-56 w-56 rounded-full bg-taupe/10" />
      <div className="relative">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-sm text-areia/80">{sub}</p>}
      </div>
      {actions && <div className="relative flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

type Variante = "primary" | "secondary" | "ghost" | "danger" | "success";
const VAR: Record<Variante, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm",
  secondary:
    "border border-zinc-200 bg-[#fffdfa] text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
  ghost: "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
  success: "bg-emerald-600 text-white hover:bg-emerald-700",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...p
}: ComponentProps<"button"> & { variant?: Variante; size?: "sm" | "md" }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-4 text-sm",
        VAR[variant],
        `btn-${variant}`,
        className,
      )}
      {...p}
    />
  );
}

export function LinkButton({
  variant = "primary",
  className,
  ...p
}: ComponentProps<typeof Link> & { variant?: Variante }) {
  return (
    <Link
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition",
        VAR[variant],
        `btn-${variant}`,
        className,
      )}
      {...p}
    />
  );
}

export function Badge({ cor = "zinc", children, className }: { cor?: string; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium",
        COR_BADGE[cor] ?? COR_BADGE.zinc,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: StatusConteudo }) {
  const s = statusInfo(status);
  return <Badge cor={s.cor}>{s.label}</Badge>;
}

export function CanalTag({ canal }: { canal: Canal }) {
  return <span className="text-[11px] font-medium text-zinc-500">{CANAL_LABEL[canal]}</span>;
}

export function Avatar({ iniciais, cor, size = "md" }: { iniciais: string; cor: string; size?: "sm" | "md" | "lg" }) {
  const s = size === "sm" ? "h-6 w-6 text-[10px]" : size === "lg" ? "h-12 w-12 text-base" : "h-8 w-8 text-xs";
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", cor, s)}>
      {iniciais}
    </span>
  );
}

export function ClienteLogo({ nome, cor, size = "md" }: { nome: string; cor: string; size?: "sm" | "md" | "lg" }) {
  const ini = nome
    .split(" ")
    .filter((p) => p.length > 2)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
  const s = size === "sm" ? "h-7 w-7 text-[10px]" : size === "lg" ? "h-14 w-14 text-lg" : "h-9 w-9 text-xs";
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-lg font-bold text-white", cor, s)}>
      {ini}
    </span>
  );
}

export function StatCard({
  label,
  valor,
  detalhe,
  icon,
  tom = "zinc",
}: {
  label: string;
  valor: ReactNode;
  detalhe?: ReactNode;
  icon?: ReactNode;
  tom?: "zinc" | "brand" | "amber" | "rose" | "emerald";
}) {
  const tons = {
    zinc: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    brand: "bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    rose: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
    emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm text-zinc-500">{label}</p>
        {icon && <span className={cn("rounded-lg p-2", tons[tom])}>{icon}</span>}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-zinc-500">{detalhe}</p>}
    </Card>
  );
}

export function Progress({ valor, max, cor = "bg-brand-500" }: { valor: number; max: number; cor?: string }) {
  const pct = Math.min(100, Math.round((valor / max) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
      <div className={cn("h-full rounded-full", pct >= 90 ? "bg-rose-500" : cor)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Input({ className, ...p }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:ring-brand-900",
        className,
      )}
      {...p}
    />
  );
}

export function Select({ className, ...p }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-brand-400 dark:border-zinc-700 dark:bg-zinc-900",
        className,
      )}
      {...p}
    />
  );
}

export function Textarea({ className, ...p }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none placeholder:text-zinc-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:ring-brand-900",
        className,
      )}
      {...p}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">{children}</label>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-zinc-500">{children}</p>;
}

// Miniatura colorida que simula a arte do post
export function ArtePreview({ cor, titulo, formato, className }: { cor: string; titulo: string; formato: string; className?: string }) {
  return (
    <div className={cn("relative flex aspect-square flex-col justify-end overflow-hidden rounded-lg p-3 text-white", cor, className)}>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-white/10" />
      <span className="relative mb-1 w-fit rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-medium backdrop-blur">{formato}</span>
      <p className="relative line-clamp-3 text-sm font-semibold leading-tight">{titulo}</p>
    </div>
  );
}
