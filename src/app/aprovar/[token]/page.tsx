import { PortalAprovacao } from "@/components/portal-aprovacao";
import { HOJE, linksAprovacao } from "@/lib/mock";

export function generateStaticParams() {
  return Object.keys(linksAprovacao).map((token) => ({ token }));
}

// Página pública: acesso sem login, liberado apenas por um token único,
// com validade e possibilidade de revogação
export default async function AprovarPage({ params }: PageProps<"/aprovar/[token]">) {
  const { token } = await params;
  const link = linksAprovacao[token];

  if (!link || link.expira < HOJE) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-semibold">Link inválido ou expirado</h1>
          <p className="mt-2 text-sm text-zinc-500">Peça um novo link de aprovação para a sua agência.</p>
        </div>
      </div>
    );
  }

  return <PortalAprovacao modo="link" clienteId={link.clienteId} conteudoIds={link.conteudoIds} expira={link.expira} />;
}
