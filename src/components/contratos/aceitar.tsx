"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { aceitarAction } from "@/app/contrato/[token]/actions";
import { Button, Input } from "@/components/ui";
import { usePronto } from "@/lib/formulario";

export function Aceitar({ token, envio, agencia }: { token: string; envio: string; agencia: string }) {
  const router = useRouter();
  const pronto = usePronto();
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();

  function aceitar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    iniciar(async () => {
      const r = await aceitarAction(token, { nome: String(f.get("nome")), documento: String(f.get("documento")), concordo: f.get("concordo") === "on", envio });
      setErro(r.erro);
      if (!r.erro) router.refresh();
    });
  }

  const claro = "mt-1.5 dark:border-zinc-200 dark:bg-white";
  return (
    <form onSubmit={aceitar} className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-800 print:hidden">
      <h2 className="font-semibold">Aceitar o contrato</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">Seu nome completo<Input name="nome" required minLength={5} maxLength={120} autoComplete="name" className={claro} /></label>
        <label className="block text-sm">CPF ou CNPJ<Input name="documento" required inputMode="numeric" maxLength={20} autoComplete="off" className={claro} /></label>
      </div>
      <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" name="concordo" required className="mt-0.5 h-4 w-4 shrink-0 accent-vinho" /> Li o contrato acima e concordo com ele.</label>
      {erro && <p role="alert" className="mt-3 text-sm text-rose-600">{erro}</p>}
      <Button type="submit" variant="success" disabled={enviando || !pronto} className="mt-4 h-11 w-full"><Check size={16} /> {enviando ? "Registrando…" : "Registrar aceite"}</Button>
      <p className="mt-3 text-xs text-zinc-500">{agencia} recebe o seu nome, o documento, a data e o horário. Ficou com dúvida em alguma parte? Fale com a agência antes de aceitar.</p>
    </form>
  );
}
