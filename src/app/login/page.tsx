import Link from "next/link";
import { Logo } from "@/components/shell";
import { Input, Label, LinkButton } from "@/components/ui";

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-16">
        <Logo />
        <h1 className="mt-10 text-2xl font-semibold tracking-tight">Entrar na sua conta</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Não tem conta? <Link href="/cadastro" className="font-medium text-brand-600 dark:text-brand-300">Teste grátis por 14 dias</Link>
        </p>
        <form className="mt-8 max-w-sm space-y-4">
          <div><Label>E-mail</Label><Input type="email" defaultValue="mariana@studiolumen.com.br" /></div>
          <div>
            <div className="flex justify-between"><Label>Senha</Label><a className="text-xs text-brand-600 dark:text-brand-300">Esqueci a senha</a></div>
            <Input type="password" defaultValue="demonstracao" />
          </div>
          <LinkButton href="/dashboard" className="w-full">Entrar</LinkButton>
          <div className="space-y-1 pt-4 text-xs text-zinc-500">
            <p>Atalhos da demonstração:</p>
            <p>
              <Link href="/portal" className="text-brand-600 dark:text-brand-300">Entrar como cliente final</Link> ·{" "}
              <Link href="/admin" className="text-brand-600 dark:text-brand-300">Entrar como superadmin</Link>
            </p>
          </div>
        </form>
      </div>
      <div className="hidden bg-gradient-to-br from-brand-600 via-brand-700 to-fuchsia-700 p-16 text-white lg:flex lg:flex-col lg:justify-end">
        <p className="text-3xl font-semibold leading-tight">“Reduzi pela metade o tempo que eu gastava cobrando aprovação de cliente.”</p>
        <p className="mt-4 text-sm text-white/70">Depoimento ilustrativo do protótipo</p>
      </div>
    </div>
  );
}
