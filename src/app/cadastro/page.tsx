import Link from "next/link";
import { AuthLayout } from "@/components/auth/layout";
import { FormCadastro } from "@/components/auth/forms";

export default function CadastroPage() {
  return (
    <AuthLayout
      titulo="Crie sua conta"
      sub={
        <>
          Já tem conta?{" "}
          <Link href="/login" className="font-medium text-vinho dark:text-brand-300">
            Entrar
          </Link>
        </>
      }
    >
      <FormCadastro />
    </AuthLayout>
  );
}
