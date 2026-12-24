import { Suspense } from "react";
import { Alerta, AuthLayout } from "@/components/auth/layout";
import { FormRedefinirSenha } from "@/components/auth/forms";
import { LinkButton } from "@/components/ui";

async function Conteudo({ searchParams }: { searchParams: PageProps<"/redefinir-senha">["searchParams"] }) {
  const { token, error } = await searchParams;
  if (!token || error)
    return (
      <div className="space-y-4">
        <Alerta>Este link expirou ou já foi usado. Peça um novo para continuar.</Alerta>
        <LinkButton href="/esqueci-senha" className="w-full">Pedir novo link</LinkButton>
      </div>
    );
  return <FormRedefinirSenha />;
}

export default function RedefinirSenhaPage({ searchParams }: PageProps<"/redefinir-senha">) {
  return (
    <AuthLayout titulo="Crie uma nova senha" sub="Ela precisa ter pelo menos 8 caracteres.">
      <Suspense><Conteudo searchParams={searchParams} /></Suspense>
    </AuthLayout>
  );
}
