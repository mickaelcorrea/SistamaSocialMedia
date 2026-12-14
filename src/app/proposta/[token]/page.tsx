import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Documento } from "@/components/propostas/documento";
import { BotaoPdf, Responder } from "@/components/propostas/responder";
import { propostaDoCliente } from "@/server/propostas";

export const metadata: Metadata = { title: "Proposta", robots: { index: false, follow: false } };

// Página pública: o acesso vem só do token, que é único e não dá para adivinhar
export default function PropostaPage({ params }: PageProps<"/proposta/[token]">) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-zinc-500">Carregando…</div>}>
      <Conteudo params={params} />
    </Suspense>
  );
}

const quando = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "long" }).format(new Date(iso));

async function Conteudo({ params }: { params: Promise<{ token: string }> }) {
  // Cada visita consulta o banco: nada aqui pode ser preparado antes
  await connection();
  const { token } = await params;
  const d = await propostaDoCliente(token);
  if (!d) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-semibold">Proposta indisponível</h1>
          <p className="mt-2 text-sm text-zinc-500">A agência pode estar atualizando a proposta. Fale com ela ou tente de novo mais tarde.</p>
        </div>
      </div>
    );
  }
  const caixa = "rounded-xl border p-4 text-sm print:hidden";
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4 sm:py-10 print:max-w-none print:p-0">
      <Documento d={d.documento} />
      {d.status === "aprovada" && (
        <p className={`${caixa} border-emerald-200 bg-emerald-50 text-emerald-900`}>
          <strong>Proposta aprovada</strong>{d.respostaNome && ` por ${d.respostaNome}`}{d.respondidaEm && ` em ${quando(d.respondidaEm)}`}. A agência já pode seguir com os próximos passos.
        </p>
      )}
      {d.status === "recusada" && <p className={`${caixa} border-zinc-200 bg-white text-zinc-700`}>Esta proposta foi recusada{d.respondidaEm && ` em ${quando(d.respondidaEm)}`}.</p>}
      {d.status === "enviada" && d.vencida && <p className={`${caixa} border-amber-200 bg-amber-50 text-amber-900`}>A validade desta proposta terminou. Peça uma nova para {d.documento.agencia}.</p>}
      {d.status === "enviada" && !d.vencida && <Responder token={token} envio={d.envio} agencia={d.documento.agencia} />}
      <div className="flex justify-center print:hidden"><BotaoPdf /></div>
    </main>
  );
}
