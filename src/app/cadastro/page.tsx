"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { Logo } from "@/components/shell";
import { Button, Card, Input, Label, LinkButton } from "@/components/ui";
import { planosSaaS } from "@/lib/mock";
import { brl, cn } from "@/lib/utils";

const PASSOS = ["Conta", "Organização", "Plano", "Pronto"];

export default function CadastroPage() {
  const [passo, setPasso] = useState(0);
  const [plano, setPlano] = useState("pro");
  const [anual, setAnual] = useState(false);

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Logo />
      <ol className="mt-10 flex items-center gap-2 text-xs">
        {PASSOS.map((p, i) => (
          <li key={p} className="flex flex-1 items-center gap-2">
            <span className={cn("grid h-6 w-6 place-items-center rounded-full font-medium", i <= passo ? "bg-brand-600 text-white" : "bg-zinc-200 text-zinc-500 dark:bg-zinc-800")}>
              {i < passo ? <Check size={12} /> : i + 1}
            </span>
            <span className={i === passo ? "font-medium" : "text-zinc-500"}>{p}</span>
            {i < PASSOS.length - 1 && <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />}
          </li>
        ))}
      </ol>

      <Card className="mt-8 p-6">
        {passo === 0 && (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold">Crie sua conta</h1>
            <div><Label>Seu nome</Label><Input placeholder="Nome completo" /></div>
            <div><Label>E-mail</Label><Input type="email" /></div>
            <div><Label>Senha</Label><Input type="password" /></div>
            <label className="flex gap-2 text-xs text-zinc-500">
              <input type="checkbox" className="accent-brand-600" /> Li e aceito os termos de uso e a política de privacidade (LGPD)
            </label>
          </div>
        )}
        {passo === 1 && (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold">Sua organização</h1>
            <div><Label>Nome da agência ou do seu perfil profissional</Label><Input placeholder="Ex.: Studio Lumen" /></div>
            <div><Label>Quantos clientes você atende hoje?</Label>
              <div className="flex flex-wrap gap-2">{["1–5", "6–15", "16–40", "Mais de 40"].map((o) => <button key={o} className="rounded-full border border-zinc-200 px-3 py-1 text-sm hover:border-brand-400 dark:border-zinc-700">{o}</button>)}</div>
            </div>
            <div><Label>Você trabalha</Label>
              <div className="flex flex-wrap gap-2">{["Sozinho(a)", "Com 2 a 5 pessoas", "Com mais de 5"].map((o) => <button key={o} className="rounded-full border border-zinc-200 px-3 py-1 text-sm hover:border-brand-400 dark:border-zinc-700">{o}</button>)}</div>
            </div>
          </div>
        )}
        {passo === 2 && (
          <div>
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-semibold">Escolha o plano</h1>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={anual} onChange={() => setAnual(!anual)} className="accent-brand-600" /> Anual (2 meses grátis)
              </label>
            </div>
            <div className="mt-4 space-y-3">
              {planosSaaS.map((p) => (
                <button key={p.id} onClick={() => setPlano(p.id)} className={cn("flex w-full items-center gap-4 rounded-lg border p-4 text-left", plano === p.id ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30" : "border-zinc-200 dark:border-zinc-700")}>
                  <span className={cn("h-4 w-4 rounded-full border-2", plano === p.id ? "border-brand-600 bg-brand-600" : "border-zinc-300")} />
                  <div className="flex-1">
                    <p className="font-medium">{p.nome}</p>
                    <p className="text-xs text-zinc-500">{p.clientes} clientes · {p.colaboradores} colaboradores · {p.creditosIA} créditos de IA</p>
                  </div>
                  <p className="font-semibold">{anual ? `${brl(p.anual)}/ano` : `${brl(p.mensal)}/mês`}</p>
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs text-zinc-500">14 dias grátis. A cobrança só começa depois, pelo gateway (Asaas ou Mercado Pago), via Pix, boleto ou cartão.</p>
          </div>
        )}
        {passo === 3 && (
          <div className="py-6 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950"><Check size={28} /></span>
            <h1 className="mt-4 text-xl font-semibold">Tudo pronto!</h1>
            <p className="mt-1 text-sm text-zinc-500">Próximos passos: cadastre o primeiro cliente, convide sua equipe e conecte o Instagram.</p>
            <LinkButton href="/dashboard" className="mt-6">Ir para o painel</LinkButton>
          </div>
        )}

        {passo < 3 && (
          <div className="mt-6 flex justify-between">
            {passo > 0 ? <Button variant="ghost" onClick={() => setPasso(passo - 1)}>Voltar</Button> : <Link href="/login" className="self-center text-sm text-zinc-500">Já tenho conta</Link>}
            <Button onClick={() => setPasso(passo + 1)}>{passo === 2 ? "Começar teste grátis" : "Continuar"}</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
