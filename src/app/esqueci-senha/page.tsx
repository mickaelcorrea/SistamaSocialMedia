import Link from "next/link";
import { AuthLayout } from "@/components/auth/layout";
import { FormEsqueciSenha } from "@/components/auth/forms";

export default function EsqueciSenhaPage() {
  return (
    <AuthLayout
      titulo="Esqueceu a senha?"
      sub={
        <>
          Informe seu e-mail e enviaremos um link.{" "}
          <Link href="/login" className="font-medium text-vinho dark:text-brand-300">Voltar ao login</Link>
        </>
      }
    >
      <FormEsqueciSenha />
    </AuthLayout>
  );
}
