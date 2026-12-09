import Link from "next/link";
import { Check, CalendarDays, CheckCircle2, Sparkles, BarChart3, Users, Wallet } from "lucide-react";
import { Logo, ThemeToggle } from "@/components/shell";
import { LinkButton } from "@/components/ui";
import { planosSaaS } from "@/lib/mock";
import { brl } from "@/lib/utils";

const RECURSOS = [
  { icon: CalendarDays, t: "Calendário editorial", d: "Planeje todos os clientes num só lugar e reagende arrastando." },
  { icon: CheckCircle2, t: "Aprovação sem atrito", d: "O cliente aprova por login ou por um link seguro, sem criar conta." },
  { icon: Sparkles, t: "IA com o briefing", d: "Legendas, roteiros e ideias no tom de voz de cada cliente." },
  { icon: BarChart3, t: "Relatórios em PDF", d: "Métricas, melhores posts e recomendações com a sua marca." },
  { icon: Users, t: "Equipe e permissões", d: "Cada colaborador vê só os clientes e módulos liberados." },
  { icon: Wallet, t: "Financeiro e propostas", d: "Mensalidades, inadimplência, propostas e contratos." },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-creme dark:bg-zinc-950">
      <div className="banner bg-gradient-to-b from-vinho-escuro via-vinho to-vinho-escuro text-creme">
      <header className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-5">
        <Logo />
        <nav className="ml-8 hidden gap-6 text-sm text-areia/80 md:flex">
          <a href="#recursos">Recursos</a>
          <a href="#planos">Planos</a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="px-3 text-sm font-medium">Entrar</Link>
          <LinkButton href="/cadastro">Teste grátis</LinkButton>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 text-center">
        <span className="rounded-full border border-areia/30 bg-white/5 px-3 py-1 text-xs font-medium text-areia">
          Feito para Social Medias e agências
        </span>
        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
          Planejamento, aprovação e relatórios dos seus clientes num só lugar
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-areia/80">
          Pare de caçar aprovação no WhatsApp e planilha de pauta. Organize a produção, deixe o cliente aprovar com um clique e mostre resultado.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <LinkButton href="/cadastro" className="h-11 px-6">Começar 14 dias grátis</LinkButton>
          <LinkButton href="/dashboard" variant="secondary" className="h-11 px-6">Ver demonstração</LinkButton>
        </div>
        <div className="mx-auto -mb-36 mt-14 max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-2 shadow-2xl shadow-black/30">
          <div className="grid grid-cols-7 gap-1 rounded-xl bg-[#fffdfa] p-3 text-left dark:bg-zinc-950">
            {Array.from({ length: 21 }, (_, i) => (
              <div key={i} className="h-20 rounded-md border border-zinc-100 p-1.5 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400">{i + 1}</span>
                {[2, 5, 8, 9, 12, 15, 17, 19].includes(i) && (
                  <div className={`mt-1 h-3 rounded ${["bg-vinho", "bg-taupe", "bg-brand-300", "bg-areia"][i % 4]}`} />
                )}
                {[5, 12, 17].includes(i) && <div className="mt-1 h-3 w-2/3 rounded bg-vinho-escuro/70" />}
              </div>
            ))}
          </div>
        </div>
      </section>
      </div>

      <section id="recursos" className="bg-areia/40 pb-20 pt-56 dark:bg-zinc-900/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 sm:grid-cols-2 lg:grid-cols-3">
          {RECURSOS.map(({ icon: Icon, t, d }) => (
            <div key={t}>
              <span className="inline-grid h-10 w-10 place-items-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200"><Icon size={20} /></span>
              <h3 className="mt-4 font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-zinc-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="planos" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-semibold tracking-tight">Planos que crescem com você</h2>
        <p className="mt-2 text-center text-zinc-500">Mensal ou anual com 2 meses grátis. Cancele quando quiser.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {planosSaaS.map((p) => (
            <div key={p.id} className={`rounded-2xl border p-6 ${p.id === "pro" ? "banner border-vinho bg-gradient-to-br from-vinho-escuro to-vinho text-creme shadow-xl shadow-vinho-escuro/20" : "border-zinc-200 bg-[#fffdfa] dark:border-zinc-800 dark:bg-zinc-900"}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{p.nome}</h3>
                {p.id === "pro" && <span className="rounded-full bg-creme px-2 py-0.5 text-[11px] font-medium text-vinho-escuro">Mais escolhido</span>}
              </div>
              <p className="mt-4 text-4xl font-semibold">{brl(p.mensal)}<span className="text-base font-normal opacity-70">/mês</span></p>
              <p className={`text-xs ${p.id === "pro" ? "text-areia/80" : "text-zinc-500"}`}>ou {brl(p.anual)}/ano</p>
              <ul className="mt-6 space-y-2 text-sm">
                {[`Até ${p.clientes} clientes`, `${p.colaboradores} colaborador${p.colaboradores > 1 ? "es" : ""}`, `${p.armazenamentoGb} GB de arquivos`, `${p.creditosIA.toLocaleString("pt-BR")} créditos de IA/mês`, "Portal e links de aprovação", "Relatórios em PDF"].map((f) => (
                  <li key={f} className="flex gap-2"><Check size={16} className="shrink-0 text-taupe" /> {f}</li>
                ))}
              </ul>
              <LinkButton href="/cadastro" variant={p.id === "pro" ? "primary" : "secondary"} className="mt-6 w-full">Assinar {p.nome}</LinkButton>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-zinc-100 py-8 text-center text-xs text-zinc-400 dark:border-zinc-900">
        Pauta (nome provisório) · protótipo de navegação, sem backend
      </footer>
    </div>
  );
}
