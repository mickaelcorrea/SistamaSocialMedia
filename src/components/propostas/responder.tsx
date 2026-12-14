"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, FileDown } from "lucide-react";
import { responderAction } from "@/app/proposta/[token]/actions";
import { Button, Input, Textarea } from "@/components/ui";
import { usePronto } from "@/lib/formulario";

export function BotaoPdf() {
  return <Button type="button" variant="secondary" onClick={() => window.print()}><FileDown size={16} /> Salvar em PDF</Button>;
}

export function Responder({ token, envio, agencia }: { token: string; envio: string; agencia: string }) {
  const router = useRouter();
  const pronto = usePronto();
  const [recusar, setRecusar] = useState(false);
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();

  function responder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    iniciar(async () => {
      const r = await responderAction(token, { decisao: recusar ? "recusada" : "aprovada", nome: String(f.get("nome")), comentario: String(f.get("comentario") ?? ""), envio });
      setErro(r.erro);
      if (!r.erro) router.refresh();
    });
  }

  return (
    <form onSubmit={responder} className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-800 print:hidden">
      <h2 className="font-semibold">{recusar ? "Recusar a proposta" : "Aceitar a proposta"}</h2>
      <label className="mt-4 block text-sm">Seu nome<Input name="nome" required minLength={2} maxLength={120} autoComplete="name" className="mt-1.5 dark:border-zinc-200 dark:bg-white" /></label>
      <label className="mt-3 block text-sm">{recusar ? "O que faltou? (opcional)" : "Recado para a agência (opcional)"}<Textarea name="comentario" rows={2} maxLength={2000} className="mt-1.5 dark:border-zinc-200 dark:bg-white" /></label>
      {erro && <p role="alert" className="mt-3 text-sm text-rose-600">{erro}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" variant={recusar ? "danger" : "success"} disabled={enviando || !pronto} className="h-11 flex-1 whitespace-nowrap">
          {!recusar && <Check size={16} />} {enviando ? "Enviando…" : recusar ? "Confirmar recusa" : "Aceitar proposta"}
        </Button>
        <button type="button" onClick={() => setRecusar(!recusar)} className="h-11 px-4 text-sm text-zinc-600 underline">{recusar ? "Voltar" : "Não quero aceitar"}</button>
      </div>
      <p className="mt-3 text-xs text-zinc-500">{recusar ? `${agencia} vai receber a sua resposta.` : `Ao aceitar, ${agencia} recebe o seu nome, a data e o horário da resposta.`}</p>
    </form>
  );
}
