"use client";

import { JanelaMensagem } from "@/components/conteudos/whatsapp";
import { mensagemDeProposta, type EnvioProposta } from "@/lib/proposta";

export function JanelaProposta({ envio, aoFechar }: { envio: EnvioProposta; aoFechar: () => void }) {
  return (
    <JanelaMensagem
      titulo={`Enviar proposta para ${envio.empresa}`}
      telefone={envio.telefone}
      mensagem={() => mensagemDeProposta(envio, `${window.location.origin}/proposta/${envio.token}`)}
      aoFechar={aoFechar}
    />
  );
}
