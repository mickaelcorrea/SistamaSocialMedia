"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input, Label } from "@/components/ui";
import { authClient, mensagemDeErro } from "@/lib/auth-client";
import { Alerta } from "./layout";

export function AceitarConvite({ conviteId, email, logadoComo }: { conviteId: string; email: string; logadoComo: string | null }) {
  const router = useRouter();
  const [modo, setModo] = useState<"criar" | "entrar">("criar");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aceitar() {
    const r = await authClient.organization.acceptInvitation({ invitationId: conviteId });
    if (r.error) {
      setErro(mensagemDeErro(r.error));
      setEnviando(false);
      return;
    }
    await authClient.organization.setActive({ organizationId: r.data!.invitation.organizationId });
    router.replace("/dashboard");
    router.refresh();
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const f = new FormData(e.currentTarget);
    const senha = String(f.get("senha"));
    const r =
      modo === "criar"
        ? await authClient.signUp.email({ name: String(f.get("nome")).trim(), email, password: senha })
        : await authClient.signIn.email({ email, password: senha });
    if (r.error) {
      setErro(mensagemDeErro(r.error));
      setEnviando(false);
      return;
    }
    await aceitar();
  }

  if (logadoComo && logadoComo.toLowerCase() === email.toLowerCase()) {
    return (
      <div className="space-y-4">
        {erro && <Alerta>{erro}</Alerta>}
        <Button className="w-full" disabled={enviando} onClick={() => { setEnviando(true); aceitar(); }}>
          {enviando ? "Entrando na equipe…" : "Aceitar convite"}
        </Button>
      </div>
    );
  }

  if (logadoComo) {
    return (
      <div className="space-y-4">
        <Alerta>
          Este convite é para <strong>{email}</strong>, mas você está conectado como {logadoComo}.
        </Alerta>
        <Button variant="secondary" className="w-full" onClick={async () => { await authClient.signOut(); router.refresh(); }}>
          Sair e continuar
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="flex rounded-lg border border-zinc-200 p-0.5 text-sm dark:border-zinc-700">
        {(["criar", "entrar"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setModo(m)}
            className={`flex-1 rounded-md py-1.5 ${modo === m ? "bg-vinho text-creme" : "text-zinc-600 dark:text-zinc-300"}`}
          >
            {m === "criar" ? "Sou novo aqui" : "Já tenho conta"}
          </button>
        ))}
      </div>
      {erro && <Alerta>{erro}</Alerta>}
      <div>
        <Label>E-mail</Label>
        <Input value={email} readOnly className="bg-zinc-50" />
      </div>
      {modo === "criar" && (
        <div>
          <Label>Seu nome</Label>
          <Input name="nome" required minLength={2} autoComplete="name" />
        </div>
      )}
      <div>
        <Label>{modo === "criar" ? "Crie uma senha" : "Senha"}</Label>
        <Input name="senha" type="password" required minLength={8} autoComplete={modo === "criar" ? "new-password" : "current-password"} />
      </div>
      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Aguarde…" : "Entrar na equipe"}
      </Button>
    </form>
  );
}
