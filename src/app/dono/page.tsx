import { Suspense } from "react";
import { connection } from "next/server";
import { FormAcessoDono } from "@/components/auth/acesso-dono";
import { Alerta, AuthLayout } from "@/components/auth/layout";
import { acessoDoDonoLigado } from "@/server/acesso-dono";

export const metadata = { robots: { index: false } };

async function Conteudo() {
  await connection(); // lê a variável a cada acesso, não na hora de publicar
  return acessoDoDonoLigado() ? <FormAcessoDono /> : <Alerta>Esta página está desligada.</Alerta>;
}

export default function DonoPage() {
  return (
    <AuthLayout titulo="Acesso do dono do sistema" sub="Só para quem administra o Pauta. Não precisa de agência.">
      <Suspense><Conteudo /></Suspense>
    </AuthLayout>
  );
}
