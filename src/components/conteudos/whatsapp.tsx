"use client";

import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Copy, MessageCircle, X } from "lucide-react";
import { Button, Textarea } from "@/components/ui";
import { abrirEnvioAction, enviarAction } from "@/app/(app)/conteudos/actions";
import { enderecoWhats, mensagemDeAprovacao, numeroWhats, type DadosEnvio } from "@/lib/whatsapp";

export function JanelaWhats({ dados, aoFechar }: { dados: DadosEnvio; aoFechar: () => void }) {
  return (
    <JanelaMensagem
      titulo={`Enviar para ${dados.cliente}`}
      telefone={dados.telefone}
      mensagem={() => mensagemDeAprovacao(dados, `${window.location.origin}/aprovar/${dados.token}`)}
      aoFechar={aoFechar}
    />
  );
}

/** Mensagem pronta, que a pessoa edita aqui ou no próprio WhatsApp antes de mandar */
export function JanelaMensagem({ titulo, telefone, mensagem, aoFechar }: { titulo: string; telefone: string; mensagem: () => string; aoFechar: () => void }) {
  const [texto, setTexto] = useState(mensagem);
  const [copiado, setCopiado] = useState(false);
  const temNumero = !!numeroWhats(telefone);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" onKeyDown={(e) => e.key === "Escape" && aoFechar()}>
      <div role="dialog" aria-modal="true" aria-label="Enviar pelo WhatsApp" className="w-full max-w-md rounded-2xl bg-[#fffdfa] p-5 text-zinc-800 shadow-xl dark:bg-zinc-900 dark:text-zinc-100">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h2 className="font-semibold">{titulo}</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {temNumero
                ? `Vai abrir a conversa com ${telefone}. Nada é enviado até você confirmar no WhatsApp.`
                : "Não há um WhatsApp válido cadastrado, então você escolhe o contato no WhatsApp."}
            </p>
          </div>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">
            <X size={18} />
          </button>
        </div>
        <Textarea autoFocus rows={8} value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Mensagem" className="mt-4" />
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={enderecoWhats(telefone, texto)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
          >
            <MessageCircle size={16} /> Abrir WhatsApp
          </a>
          <Button
            type="button"
            variant="secondary"
            className="h-10"
            onClick={() => navigator.clipboard.writeText(texto).then(() => setCopiado(true), () => setCopiado(false))}
          >
            <Copy size={14} /> {copiado ? "Copiada!" : "Copiar"}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// A janela fica acima das listas: ao enviar, o conteúdo muda de lista e o botão clicado some
const AbrirWhats = createContext<(d: DadosEnvio) => void>(() => {});

export function ComWhats({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState<DadosEnvio>();
  return (
    <AbrirWhats value={setDados}>
      {children}
      {dados && <JanelaWhats dados={dados} aoFechar={() => setDados(undefined)} />}
    </AbrirWhats>
  );
}

export const useAbrirWhats = () => useContext(AbrirWhats);

/** Botão das listas. Com `novo`, coloca o conteúdo em aprovação antes de abrir a mensagem. */
export function BotaoWhats({ conteudoId, novo = false }: { conteudoId: string; novo?: boolean }) {
  const aoAbrir = useAbrirWhats();
  const [erro, setErro] = useState<string>();
  const [pendente, iniciar] = useTransition();
  return (
    <span className="flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        variant={novo ? "primary" : "success"}
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            setErro(undefined);
            const r = await (novo ? enviarAction : abrirEnvioAction)(conteudoId);
            if (r?.envio) aoAbrir(r.envio);
            else setErro(r?.erro);
          })
        }
      >
        <MessageCircle size={14} /> {pendente ? "Preparando…" : novo ? "Enviar para aprovação" : "WhatsApp"}
      </Button>
      {erro && <span role="alert" className="text-xs text-rose-600">{erro}</span>}
    </span>
  );
}
