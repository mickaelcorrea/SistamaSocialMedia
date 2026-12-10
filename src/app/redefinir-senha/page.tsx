import { AuthLayout } from "@/components/auth/layout";
import { FormRedefinirSenha } from "@/components/auth/forms";

export default function RedefinirSenhaPage() {
  return (
    <AuthLayout titulo="Crie uma nova senha" sub="Ela precisa ter pelo menos 8 caracteres.">
      <FormRedefinirSenha />
    </AuthLayout>
  );
}
