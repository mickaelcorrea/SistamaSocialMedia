"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  LayoutDashboard, Users, CalendarDays, Layers, CheckCircle2, Sparkles, BarChart3,
  ListTodo, FolderOpen, Wallet, FileText, FileSignature, Settings, Search, Bell,
  Moon, Sun, Menu, X, LogOut, ShieldCheck, UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "./ui";
import { organizacao } from "@/lib/mock";
import { authClient } from "@/lib/auth-client";
import { PAPEL_LABEL, type Papel } from "@/lib/permissions";

export type ShellUsuario = { nome: string; email: string; organizacao: string; papel: string; totalClientes: number; aguardando: number };

export function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase() || "?";
}


const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/calendario", label: "Calendário", icon: CalendarDays },
  { href: "/conteudos", label: "Conteúdos", icon: Layers },
  { href: "/aprovacoes", label: "Aprovações", icon: CheckCircle2, badge: "aguardando" as const },
  { href: "/ia", label: "IA", icon: Sparkles },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/tarefas", label: "Tarefas", icon: ListTodo },
  { href: "/biblioteca", label: "Biblioteca", icon: FolderOpen },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/propostas", label: "Propostas", icon: FileText },
  { href: "/contratos", label: "Contratos", icon: FileSignature },
  { href: "/equipe", label: "Equipe", icon: UserPlus },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

export function Logo({ className }: { className?: string }) {
  // Cor do texto herdada: creme no menu vinho, escura nas páginas claras
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span className="logo-mark grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-vinho to-vinho-escuro text-sm font-bold text-creme">
        P
      </span>
      <span className="text-lg">Pauta</span>
    </Link>
  );
}

export function ThemeToggle() {
  // O ícone é trocado via CSS (classe .dark no <html>), sem estado no React
  function toggle() {
    const novo = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", novo);
    try {
      localStorage.setItem("theme", novo ? "dark" : "light");
    } catch {}
  }
  return (
    <button
      onClick={toggle}
      aria-label="Alternar tema claro/escuro"
      className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
    >
      <Moon size={18} className="dark:hidden" />
      <Sun size={18} className="hidden dark:block" />
    </button>
  );
}

function Nav({ onNavigate, aguardando }: { onNavigate?: () => void; aguardando: number }) {
  const path = usePathname();
  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
      {NAV.map(({ href, label, icon: Icon, badge }) => {
        const ativo = path === href || path.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
              ativo
                ? "bg-brand-50 font-medium text-vinho dark:bg-brand-900/40 dark:text-brand-200"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800",
            )}
          >
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {badge && aguardando > 0 ? (
              <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-semibold text-white">{aguardando}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarConteudo({ onNavigate, orgNome, totalClientes, aguardando }: { onNavigate?: () => void; orgNome: string; totalClientes: number; aguardando: number }) {
  return (
    <>
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <div className="mx-3 mb-2 rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <p className="text-[11px] uppercase tracking-wide text-zinc-400">Organização</p>
        <p className="truncate text-sm font-medium">{orgNome}</p>
      </div>
      <Nav onNavigate={onNavigate} aguardando={aguardando} />
      <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
        <Link
          href="/admin"
          className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <ShieldCheck size={16} /> Painel do superadmin (demo)
        </Link>
        <div className="rounded-lg bg-gradient-to-br from-brand-50 to-areia/60 p-3 dark:from-brand-900/30 dark:to-zinc-900">
          <p className="text-xs font-medium">Plano {organizacao.plano}</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {totalClientes}/{organizacao.limites.clientes} clientes ·{" "}
            {organizacao.uso.creditosIA}/{organizacao.limites.creditosIA} créditos IA
          </p>
          <Link href="/configuracoes" className="mt-2 inline-block text-xs font-medium text-vinho dark:text-brand-300">
            Fazer upgrade →
          </Link>
        </div>
      </div>
    </>
  );
}

// Telas que já usam o banco de verdade. As outras ainda mostram dados de exemplo.
const TELAS_REAIS = ["/clientes", "/equipe", "/calendario", "/conteudos", "/aprovacoes"];

function AvisoDemo() {
  const path = usePathname();
  if (TELAS_REAIS.some((t) => path === t || path.startsWith(t + "/"))) return null;
  return (
    <p className="mb-4 rounded-lg border border-dashed border-taupe bg-areia/30 px-4 py-2 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
      Esta tela ainda mostra <strong>dados de exemplo</strong>. Clientes, Equipe, Calendário, Conteúdos e Aprovações já funcionam com dados reais.
    </p>
  );
}

export function AppShell({ children, usuario }: { children: ReactNode; usuario: ShellUsuario }) {
  const [aberto, setAberto] = useState(false);
  const router = useRouter();
  async function sair() {
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-zinc-200 bg-[#fffdfa] lg:flex dark:border-zinc-800 dark:bg-zinc-900">
        <SidebarConteudo orgNome={usuario.organizacao} totalClientes={usuario.totalClientes} aguardando={usuario.aguardando} />
      </aside>

      {aberto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAberto(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col bg-[#fffdfa] dark:bg-zinc-900">
            <button className="absolute right-3 top-4 p-2" onClick={() => setAberto(false)} aria-label="Fechar menu">
              <X size={18} />
            </button>
            <SidebarConteudo orgNome={usuario.organizacao} totalClientes={usuario.totalClientes} aguardando={usuario.aguardando} onNavigate={() => setAberto(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-zinc-200/70 bg-creme/85 px-4 backdrop-blur lg:px-8 dark:border-zinc-800 dark:bg-zinc-950/80">
          <button className="rounded-lg p-2 lg:hidden" onClick={() => setAberto(true)} aria-label="Abrir menu">
            <Menu size={20} />
          </button>
          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              placeholder="Buscar clientes, conteúdos, tarefas…"
              className="h-9 w-full rounded-lg border border-zinc-200 bg-[#fffdfa] pl-9 pr-14 text-sm outline-none focus:border-brand-400 dark:border-zinc-800 dark:bg-zinc-900"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-zinc-200 px-1.5 text-[10px] text-zinc-400 dark:border-zinc-700">
              Ctrl K
            </kbd>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <Link href="/aprovacoes" className="relative rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Notificações">
              <Bell size={18} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
            </Link>
            <div className="ml-2 flex items-center gap-2">
              <Avatar iniciais={iniciais(usuario.nome)} cor="bg-vinho" />
              <div className="hidden text-sm leading-tight md:block">
                <p className="font-medium">{usuario.nome}</p>
                <p className="text-xs text-zinc-500">{PAPEL_LABEL[usuario.papel as Papel] ?? usuario.papel}</p>
              </div>
              <button onClick={sair} className="ml-1 rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Sair" title="Sair">
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <AvisoDemo />
          {children}
        </main>
      </div>
    </div>
  );
}
