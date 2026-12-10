import Link from "next/link";
import { AuthLayout } from "@/components/auth/layout";
import { FormLogin } from "@/components/auth/forms";

export default function LoginPage() {
  return (
    <AuthLayout
      titulo="Entrar na sua conta"
      sub={
        <>
          Não tem conta?{" "}
          <Link href="/cadastro" className="font-medium text-vinho dark:text-brand-300">
            Teste grátis por 14 dias
          </Link>
        </>
      }
    >
      <FormLogin />
      {process.env.NODE_ENV !== "production" && (
        <p className="mt-6 rounded-lg bg-areia/40 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          Ambiente de desenvolvimento: depois de rodar <code>npm run db:seed</code>, entre com{" "}
          <strong>mariana@studiolumen.com.br</strong> e a senha <strong>demonstracao</strong>.
        </p>
      )}
    </AuthLayout>
  );
}
