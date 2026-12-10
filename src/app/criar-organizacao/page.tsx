import { AuthLayout } from "@/components/auth/layout";
import { FormCriarOrganizacao } from "@/components/auth/forms";

export default function CriarOrganizacaoPage() {
  return (
    <AuthLayout titulo="Crie sua organização" sub="Ela agrupa seus clientes, sua equipe e sua assinatura.">
      <FormCriarOrganizacao />
    </AuthLayout>
  );
}
