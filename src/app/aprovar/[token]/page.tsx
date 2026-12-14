import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PaginaAprovacao } from "@/components/conteudos/pagina-aprovacao";
import { paginaDoCliente } from "@/server/conteudos";

export const metadata: Metadata = {
  title: "Aprovação de conteúdos",
  robots: { index: false, follow: false },
};

// Página pública: o acesso vem só do token, que é único, tem validade e pode ser revogado
export default function AprovarPage({ params }: PageProps<"/aprovar/[token]">) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-zinc-500">Carregando…</div>}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: Promise<{ token: string }> }) {
  // Cada visita consulta o banco: nada aqui pode ser preparado antes
  await connection();
  const { token } = await params;
  const dados = await paginaDoCliente(token);

  if (!dados) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-semibold">Link inválido ou expirado</h1>
          <p className="mt-2 text-sm text-zinc-500">Peça um novo link de aprovação para a sua agência.</p>
        </div>
      </div>
    );
  }

  return <PaginaAprovacao token={token} dados={dados} />;
}
