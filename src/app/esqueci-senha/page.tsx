import Link from "next/link";
import { Alerta, AuthLayout } from "@/components/auth/layout";
import { emailConfigurado } from "@/server/email";
import { FormEsqueciSenha } from "@/components/auth/forms";

export default function EsqueciSenhaPage() {
  return (
    <AuthLayout
      titulo="Esqueceu a senha?"
      sub={
        <>
          <Link href="/login" className="font-medium text-vinho dark:text-brand-300">Voltar ao login</Link>
        </>
      }
    >
      {emailConfigurado() || process.env.NODE_ENV !== "production" ? (
        <FormEsqueciSenha />
      ) : (
        <Alerta>
          A recuperação por e-mail ainda não está ligada nesta versão de teste. Fale com quem te passou o acesso para criar uma nova senha.
        </Alerta>
      )}
    </AuthLayout>
  );
}
