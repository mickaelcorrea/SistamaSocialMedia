"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { enviarContratoAction, excluirContratoAction, mudarStatusContratoAction } from "@/app/(app)/contratos/actions";
import { BotaoPdf } from "@/components/propostas/responder";
import { Button, LinkButton } from "@/components/ui";
import { JanelaContrato } from "./editor";
import type { EnvioContrato, StatusContrato } from "@/lib/contrato";
import { usePronto } from "@/lib/formulario";

export function AcoesContrato({ id, status, podeEditar, podeExcluir }: { id: string; status: StatusContrato; podeEditar: boolean; podeExcluir: boolean }) {
  const router = useRouter();
  const pronto = usePronto();
  const [erro, setErro] = useState<string>();
  const [envio, setEnvio] = useState<EnvioContrato>();
  const [confirmar, setConfirmar] = useState<"excluir" | "encerrar">();
  const [pendente, iniciar] = useTransition();
  const travado = pendente || !pronto;
  const mudar = (para: "rascunho" | "assinado" | "encerrado") => iniciar(async () => setErro((await mudarStatusContratoAction(id, para)).erro));

  function abrirWhats() {
    iniciar(async () => {
      const r = await enviarContratoAction(id);
      setErro(r.erro);
      setEnvio(r.envio);
    });
  }
  function excluir() {
    iniciar(async () => {
      const r = await excluirContratoAction(id);
      setErro(r.erro);
      if (!r.erro) router.push("/contratos");
    });
  }

  return (
    <div className="mb-4 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        {podeEditar && status === "enviado" && (
          <>
            <Button type="button" variant="success" disabled={travado} onClick={abrirWhats}><MessageCircle size={16} /> WhatsApp</Button>
            <Button type="button" variant="secondary" disabled={travado} onClick={() => mudar("rascunho")}><Pencil size={16} /> Voltar para rascunho</Button>
          </>
        )}
        {podeEditar && (status === "rascunho" || status === "enviado") && <Button type="button" variant="secondary" disabled={travado} onClick={() => mudar("assinado")}>Já foi assinado por fora</Button>}
        {podeEditar && (status === "assinado" || status === "encerrado") && <LinkButton href={`/contratos/novo?de=${id}`}><RefreshCw size={16} /> Renovar</LinkButton>}
        {podeEditar && status === "assinado" && (confirmar === "encerrar"
          ? <Button type="button" variant="danger" disabled={travado} onClick={() => mudar("encerrado")}>Encerrar mesmo?</Button>
          : <Button type="button" variant="secondary" onClick={() => setConfirmar("encerrar")}>Encerrar</Button>)}
        {status !== "rascunho" && <BotaoPdf />}
        {podeExcluir && (confirmar === "excluir"
          ? <Button type="button" variant="danger" disabled={travado} onClick={excluir}>Excluir de vez?</Button>
          : <Button type="button" variant="ghost" onClick={() => setConfirmar("excluir")}><Trash2 size={16} /> Excluir</Button>)}
      </div>
      {erro && <p role="alert" className="mt-2 text-sm text-rose-600">{erro}</p>}
      {envio && <JanelaContrato envio={envio} aoFechar={() => setEnvio(undefined)} />}
    </div>
  );
}
