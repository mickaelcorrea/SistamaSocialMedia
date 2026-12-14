"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { salvarAgenciaAction } from "@/app/(app)/configuracoes/actions";
import { Button, Card, CardHeader, Input } from "@/components/ui";
import { authClient, mensagemDeErro } from "@/lib/auth-client";
import { usePronto } from "@/lib/formulario";

/** Cartão com formulário: cuida do envio e da mensagem de erro ou de salvo */
function Formulario({ titulo, sub, salvo, salvar, children }: {
  titulo: string; sub?: string; salvo: string; children: ReactNode;
  // Devolve a mensagem de erro, ou nada quando deu certo
  salvar: (f: FormData, form: HTMLFormElement) => Promise<string | undefined>;
}) {
  const pronto = usePronto();
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState<{ erro?: string; ok?: boolean }>({});

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setEnviando(true);
    setMsg({});
    try {
      const erro = await salvar(new FormData(form), form);
      setMsg({ erro, ok: !erro });
    } catch {
      setMsg({ erro: "Sem conexão. Tente novamente." });
    }
    setEnviando(false);
  }

  return (
    <Card>
      <CardHeader title={titulo} sub={sub} />
      <form onSubmit={enviar} className="space-y-4 p-5">
        {children}
        {msg.erro && <p role="alert" className="text-sm text-rose-600">{msg.erro}</p>}
        {msg.ok && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{salvo}</p>}
        <Button type="submit" disabled={enviando || !pronto}>{enviando ? "Salvando…" : "Salvar"}</Button>
      </form>
    </Card>
  );
}

const rotulo = "block text-xs font-medium text-zinc-600 dark:text-zinc-400 [&>input]:mt-1.5 [&>input]:font-normal";

export function DadosDaAgencia({ nome, documento }: { nome: string; documento: string }) {
  return (
    <Formulario
      titulo="Dados da agência"
      sub="O nome aparece para os seus clientes nos links e PDFs. O documento já entra preenchido nos contratos novos."
      salvo="Dados salvos."
      salvar={async (f) => (await salvarAgenciaAction({ nome: String(f.get("nome")), documento: String(f.get("documento")) })).erro}
    >
      <label className={rotulo}>Nome da agência<Input name="nome" required minLength={2} maxLength={80} defaultValue={nome} autoComplete="organization" /></label>
      <label className={rotulo}>CNPJ ou CPF (opcional)<Input name="documento" inputMode="numeric" maxLength={20} defaultValue={documento} autoComplete="off" /></label>
    </Formulario>
  );
}

export function MinhaConta({ nome, email }: { nome: string; email: string }) {
  const router = useRouter();
  return (
    <>
      <Formulario
        titulo="Sua conta"
        sub={`Você entra com ${email}`}
        salvo="Nome salvo."
        salvar={async (f) => {
          const novo = String(f.get("nome")).trim();
          if (novo.length < 2) return "Escreva o seu nome.";
          const r = await authClient.updateUser({ name: novo });
          if (r.error) return mensagemDeErro(r.error);
          router.refresh();
        }}
      >
        <label className={rotulo}>Seu nome<Input name="nome" required minLength={2} maxLength={80} defaultValue={nome} autoComplete="name" /></label>
      </Formulario>
      <Formulario
        titulo="Trocar a senha"
        sub="Os outros aparelhos conectados na sua conta vão precisar entrar de novo."
        salvo="Senha trocada."
        salvar={async (f, form) => {
          const nova = String(f.get("nova"));
          if (nova !== f.get("repetir")) return "As duas senhas novas não são iguais.";
          const r = await authClient.changePassword({ currentPassword: String(f.get("atual")), newPassword: nova, revokeOtherSessions: true });
          if (r.error) return r.error.code === "INVALID_PASSWORD" ? "A senha atual não confere." : mensagemDeErro(r.error);
          form.reset();
        }}
      >
        <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
        <label className={rotulo}>Senha atual<Input type="password" name="atual" required autoComplete="current-password" /></label>
        <label className={rotulo}>Senha nova (mínimo de 8 caracteres)<Input type="password" name="nova" required minLength={8} maxLength={128} autoComplete="new-password" /></label>
        <label className={rotulo}>Repita a senha nova<Input type="password" name="repetir" required minLength={8} maxLength={128} autoComplete="new-password" /></label>
      </Formulario>
    </>
  );
}
