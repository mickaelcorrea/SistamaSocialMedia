"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Play, Trash2 } from "lucide-react";
import { ArtePreview, Button, Card, CardHeader } from "@/components/ui";
import { anexarMidiasAction, prepararEnvioAction, removerMidiaAction, type Resultado } from "@/app/(app)/conteudos/actions";
import { MAX_MIDIAS, TIPOS_MIDIA, ehVideo, problemaNoArquivo, type MidiaVista } from "@/lib/midia";

// Envia direto ao armazenamento, avisando o andamento
function enviarArquivo(url: string, arquivo: File, aoAndar: (bytes: number) => void) {
  return new Promise<void>((ok, falha) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("Content-Type", arquivo.type);
    x.upload.onprogress = (e) => aoAndar(e.loaded);
    x.onload = () => (x.status >= 200 && x.status < 300 ? ok() : falha(new Error(String(x.status))));
    x.onerror = () => falha(new Error("rede"));
    x.send(arquivo);
  });
}

export function AnexosMidia({ conteudoId, midias, podeEditar, ligado, previa, aoTerminar }: {
  conteudoId?: string;
  midias: MidiaVista[];
  podeEditar: boolean;
  ligado: boolean;
  previa: { cor: string; titulo: string; formato: string };
  aoTerminar: (r: Resultado) => void;
}) {
  const campo = useRef<HTMLInputElement>(null);
  const [andamento, setAndamento] = useState<number | null>(null);
  const [removendo, iniciar] = useTransition();
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const podeMexer = podeEditar && ligado && !!conteudoId;

  async function escolher(lista: FileList | null) {
    const arquivos = [...(lista ?? [])];
    if (campo.current) campo.current.value = "";
    if (!arquivos.length || !conteudoId) return;
    if (midias.length + arquivos.length > MAX_MIDIAS) return aoTerminar({ erro: `Cada conteúdo aceita até ${MAX_MIDIAS} arquivos.` });
    const pedidos = arquivos.map((a) => ({ nome: a.name, tipo: a.type, tamanho: a.size }));
    const problema = pedidos.map(problemaNoArquivo).find(Boolean);
    if (problema) return aoTerminar({ erro: problema });

    aoTerminar(undefined);
    setAndamento(0);
    try {
      const { envios, erro } = await prepararEnvioAction(conteudoId, pedidos);
      if (!envios) return aoTerminar({ erro: erro ?? "Não foi possível enviar. Tente novamente." });
      const total = arquivos.reduce((s, a) => s + a.size, 0);
      let prontos = 0;
      for (const [i, a] of arquivos.entries()) {
        await enviarArquivo(envios[i].url, a, (n) => setAndamento(Math.min(99, Math.round(((prontos + n) / total) * 100))));
        prontos += a.size;
      }
      aoTerminar(await anexarMidiasAction(conteudoId, envios.map((e, i) => ({ chave: e.chave, nome: arquivos[i].name }))));
    } catch {
      aoTerminar({ erro: "O envio foi interrompido. Confira a internet e tente de novo." });
    } finally {
      setAndamento(null);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Mídia"
        sub="O cliente vê estes arquivos na aprovação"
        action={
          podeMexer && (
            <Button type="button" size="sm" variant="secondary" disabled={andamento !== null || midias.length >= MAX_MIDIAS} onClick={() => campo.current?.click()}>
              <ImagePlus size={14} /> {andamento === null ? "Adicionar" : `Enviando ${andamento}%`}
            </Button>
          )
        }
      />
      <input ref={campo} type="file" multiple hidden accept={Object.keys(TIPOS_MIDIA).join(",")} onChange={(e) => escolher(e.target.files)} aria-label="Escolher imagens e vídeos" />
      <div className="p-5">
        {andamento !== null && (
          <div role="progressbar" aria-valuenow={andamento} aria-valuemin={0} aria-valuemax={100} aria-label="Envio dos arquivos" className="mb-4 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div className="h-full rounded-full bg-vinho transition-all dark:bg-brand-400" style={{ width: `${andamento}%` }} />
          </div>
        )}
        {midias.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {midias.map((m, i) => (
              <li key={m.id}>
                <a href={m.url} target="_blank" rel="noreferrer" className="relative block aspect-square overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
                  {ehVideo(m.tipo) ? (
                    <>
                      <video src={`${m.url}#t=0.1`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                      <Play size={28} className="absolute inset-0 m-auto text-white drop-shadow" fill="currentColor" />
                    </>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element -- endereço temporário e privado do R2
                    <img src={m.url} alt={m.nome} className="h-full w-full object-cover" />
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 text-[11px] text-white">{i + 1}</span>
                </a>
                <div className="mt-1 flex items-center gap-1">
                  <span className="min-w-0 flex-1 truncate text-xs text-zinc-500" title={m.nome}>{m.nome}</span>
                  {podeMexer &&
                    (confirmar === m.id ? (
                      <button
                        type="button"
                        disabled={removendo}
                        onClick={() => iniciar(async () => { aoTerminar(await removerMidiaAction(conteudoId, m.id)); setConfirmar(null); })}
                        className="text-xs font-medium text-rose-600"
                      >
                        {removendo ? "Removendo…" : "Remover?"}
                      </button>
                    ) : (
                      <button type="button" onClick={() => setConfirmar(m.id)} aria-label={`Remover ${m.nome}`} className="p-1 text-zinc-400 hover:text-rose-600">
                        <Trash2 size={14} />
                      </button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
            <ArtePreview cor={previa.cor} titulo={previa.titulo} formato={previa.formato} />
            <p className="self-center text-sm text-zinc-500">
              {!conteudoId
                ? "Crie o conteúdo primeiro. Depois você anexa as imagens e vídeos aqui."
                : !ligado
                  ? "O envio de arquivos ainda não foi ligado neste sistema."
                  : `Nenhum arquivo ainda. Aceita até ${MAX_MIDIAS}: imagens de até 20 MB e vídeos de até 300 MB.`}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
