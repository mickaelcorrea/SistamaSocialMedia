import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BotaoPdf } from "@/components/propostas/responder";
import { FolhaRelatorio } from "@/components/relatorios/folha";
import { relatorioDoCliente } from "@/server/relatorios";

export const metadata: Metadata = { title: "Relatório", robots: { index: false, follow: false } };

// Página pública: o acesso vem só do token, que é único e não dá para adivinhar
export default function RelatorioPage({ params }: PageProps<"/relatorio/[token]">) {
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
  const r = await relatorioDoCliente(token);
  if (!r) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-semibold">Relatório indisponível</h1>
          <p className="mt-2 text-sm text-zinc-500">Peça um novo link para a sua agência.</p>
        </div>
      </div>
    );
  }
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4 sm:py-10 print:max-w-none print:p-0">
      <FolhaRelatorio r={r} />
      <div className="flex justify-center print:hidden"><BotaoPdf /></div>
    </main>
  );
}
