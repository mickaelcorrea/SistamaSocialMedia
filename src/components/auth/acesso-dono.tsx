"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { criarAcessoAction } from "@/app/dono/actions";
import { Button, Input } from "@/components/ui";
import { authClient, mensagemDeErro } from "@/lib/auth-client";
import { usePronto } from "@/lib/formulario";
import { Alerta } from "./layout";

const rotulo = "block text-xs font-medium text-zinc-600 dark:text-zinc-400 [&>input]:mt-1.5 [&>input]:font-normal";

export function FormAcessoDono() {
  const router = useRouter();
  const pronto = usePronto();
  const [erro, setErro] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    if (v("senha") !== v("confirmar")) return setErro("As senhas não conferem.");
    setErro(undefined);
    setEnviando(true);
    try {
      const r = await criarAcessoAction({ nome: v("nome"), email: v("email"), senha: v("senha"), codigo: v("codigo") });
      const falha = r.erro ?? (await authClient.signIn.email({ email: v("email").trim(), password: v("senha") }).then((s) => s.error && mensagemDeErro(s.error)));
      if (!falha) return router.replace("/admin");
      setErro(falha);
    } catch {
      setErro("Sem conexão. Tente novamente.");
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <label className={rotulo}>Seu nome<Input name="nome" required minLength={2} maxLength={80} autoComplete="name" /></label>
      <label className={rotulo}>E-mail (o mesmo da DONO_EMAILS)<Input name="email" type="email" required autoComplete="username" /></label>
      <label className={rotulo}>Crie uma senha (mínimo de 8 caracteres)<Input name="senha" type="password" required minLength={8} maxLength={128} autoComplete="new-password" /></label>
      <label className={rotulo}>Repita a senha<Input name="confirmar" type="password" required minLength={8} maxLength={128} autoComplete="new-password" /></label>
      <label className={rotulo}>Código secreto (o da DONO_CODIGO)<Input name="codigo" type="password" required autoComplete="off" /></label>
      {erro && <Alerta>{erro}</Alerta>}
      <Button type="submit" className="w-full" disabled={enviando || !pronto}>{enviando ? "Entrando…" : "Salvar e abrir o painel"}</Button>
    </form>
  );
}
