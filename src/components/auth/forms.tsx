"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input, Label } from "@/components/ui";
import { authClient, mensagemDeErro, slugDe } from "@/lib/auth-client";
import { Alerta } from "./layout";

function destino(padrao = "/dashboard") {
  const v = new URLSearchParams(window.location.search).get("voltar");
  // Só aceita caminhos internos, para não virar redirecionamento aberto
  return v && v.startsWith("/") && !v.startsWith("//") ? v : padrao;
}

export function FormLogin() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const f = new FormData(e.currentTarget);
    const { error } = await authClient.signIn.email({
      email: String(f.get("email")),
      password: String(f.get("senha")),
    });
    if (error) {
      setErro(mensagemDeErro(error));
      setEnviando(false);
      return;
    }
    router.replace(destino());
    router.refresh();
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {erro && <Alerta>{erro}</Alerta>}
      <div>
        <Label>E-mail</Label>
        <Input name="email" type="email" autoComplete="email" required autoFocus />
      </div>
      <div>
        <div className="flex justify-between">
          <Label>Senha</Label>
          <Link href="/esqueci-senha" className="text-xs text-vinho dark:text-brand-300">Esqueci a senha</Link>
        </div>
        <Input name="senha" type="password" autoComplete="current-password" required />
      </div>
      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}

export function FormCadastro() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    const f = new FormData(e.currentTarget);
    const senha = String(f.get("senha"));
    if (senha !== String(f.get("confirmar"))) return setErro("As senhas não conferem.");
    if (!f.get("termos")) return setErro("É preciso aceitar os termos de uso e a política de privacidade.");
    setEnviando(true);

    const nome = String(f.get("nome")).trim();
    const { error } = await authClient.signUp.email({ name: nome, email: String(f.get("email")), password: senha });
    if (error) {
      setErro(mensagemDeErro(error));
      setEnviando(false);
      return;
    }

    // Toda conta nova nasce com a sua organização, e a pessoa é a proprietária
    const agencia = String(f.get("agencia")).trim();
    const org = await authClient.organization.create({ name: agencia, slug: slugDe(agencia) });
    if (org.error) {
      setErro(mensagemDeErro(org.error));
      setEnviando(false);
      return;
    }
    await authClient.organization.setActive({ organizationId: org.data!.id });
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {erro && <Alerta>{erro}</Alerta>}
      <div>
        <Label>Seu nome</Label>
        <Input name="nome" required minLength={2} autoComplete="name" autoFocus />
      </div>
      <div>
        <Label>Nome da agência ou do seu perfil profissional</Label>
        <Input name="agencia" required minLength={2} placeholder="Ex.: Studio Lumen" />
      </div>
      <div>
        <Label>E-mail</Label>
        <Input name="email" type="email" required autoComplete="email" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Senha</Label>
          <Input name="senha" type="password" required minLength={8} autoComplete="new-password" />
        </div>
        <div>
          <Label>Confirmar senha</Label>
          <Input name="confirmar" type="password" required minLength={8} autoComplete="new-password" />
        </div>
      </div>
      <label className="flex gap-2 text-xs text-zinc-500">
        <input type="checkbox" name="termos" className="mt-0.5 accent-vinho" />
        Li e aceito os termos de uso e a política de privacidade (LGPD)
      </label>
      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Criando sua conta…" : "Criar conta grátis"}
      </Button>
    </form>
  );
}

export function FormCriarOrganizacao() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    const nome = String(new FormData(e.currentTarget).get("agencia")).trim();
    const org = await authClient.organization.create({ name: nome, slug: slugDe(nome) });
    if (org.error) {
      setErro(mensagemDeErro(org.error));
      setEnviando(false);
      return;
    }
    await authClient.organization.setActive({ organizationId: org.data!.id });
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {erro && <Alerta>{erro}</Alerta>}
      <div>
        <Label>Nome da agência</Label>
        <Input name="agencia" required minLength={2} autoFocus />
      </div>
      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Criando…" : "Criar organização"}
      </Button>
    </form>
  );
}

export function FormEsqueciSenha() {
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const { error } = await authClient
      .requestPasswordReset({
        email: String(new FormData(e.currentTarget).get("email")),
        redirectTo: "/redefinir-senha",
      })
      .catch(() => ({ error: { message: "Sem conexão. Tente novamente." } }));
    if (error) {
      setErro(mensagemDeErro(error));
      setEnviando(false);
      return;
    }
    // Mesma resposta exista ou não a conta, para não revelar quem é cliente
    setEnviado(true);
    setEnviando(false);
  }

  if (enviado)
    return (
      <Alerta tipo="ok">
        Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha. Ele vale por 1 hora. Se não chegar em alguns minutos, olhe também o spam.
      </Alerta>
    );

  return (
    <form onSubmit={enviar} className="space-y-4">
      {erro && <Alerta>{erro}</Alerta>}
      <div>
        <Label>E-mail da conta</Label>
        <Input name="email" type="email" required autoComplete="email" autoFocus />
      </div>
      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Enviando…" : "Enviar link"}
      </Button>
    </form>
  );
}

export function FormRedefinirSenha() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    const f = new FormData(e.currentTarget);
    const senha = String(f.get("senha"));
    if (senha !== String(f.get("confirmar"))) return setErro("As senhas não conferem.");
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) return setErro("Link inválido. Peça um novo.");
    setEnviando(true);
    const { error } = await authClient.resetPassword({ newPassword: senha, token });
    if (error) {
      setErro(mensagemDeErro(error));
      setEnviando(false);
      return;
    }
    router.replace("/login?senha=nova");
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {erro && <Alerta>{erro}</Alerta>}
      <div>
        <Label>Nova senha</Label>
        <Input name="senha" type="password" required minLength={8} autoComplete="new-password" autoFocus />
      </div>
      <div>
        <Label>Confirmar nova senha</Label>
        <Input name="confirmar" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Salvando…" : "Salvar nova senha"}
      </Button>
    </form>
  );
}
