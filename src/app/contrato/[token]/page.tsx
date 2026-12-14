import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Aceitar } from "@/components/contratos/aceitar";
import { FolhaContrato } from "@/components/contratos/folha";
import { BotaoPdf } from "@/components/propostas/responder";
import { contratoDoCliente } from "@/server/contratos";

export const metadata: Metadata = { title: "Contrato", robots: { index: false, follow: false } };

// Página pública: o acesso vem só do token, que é único e não dá para adivinhar
export default function ContratoPage({ params }: PageProps<"/contrato/[token]">) {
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
  const d = await contratoDoCliente(token);
  if (!d) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-semibold">Contrato indisponível</h1>
          <p className="mt-2 text-sm text-zinc-500">A agência pode estar atualizando o contrato. Fale com ela ou tente de novo mais tarde.</p>
        </div>
      </div>
    );
  }
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4 sm:py-10 print:max-w-none print:p-0">
      <FolhaContrato agencia={d.agencia} empresa={d.empresa} titulo={d.titulo} texto={d.texto} aceite={d.assinadoEm ? { nome: d.assinanteNome, quando: d.assinadoEm } : null} />
      {d.status === "enviado" && <Aceitar token={token} envio={d.envio} agencia={d.agencia} />}
      <div className="flex justify-center print:hidden"><BotaoPdf /></div>
    </main>
  );
}
