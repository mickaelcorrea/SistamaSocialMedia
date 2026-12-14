"use client";

import { useRef, useState, useTransition } from "react";
import { Download, File as FileIcon, FileImage, FileText, FileVideo, Search, Trash2, Type, Upload } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui";
import { baixarArquivoAction, excluirArquivoAction, prepararArquivosAction, registrarArquivosAction } from "@/app/(app)/biblioteca/actions";
import { ACEITOS, MAX_POR_VEZ, PASTAS, pastaSugerida, problemaNoArquivoLivre, tamanhoLegivel, type ArquivoVista, type Pasta } from "@/lib/arquivo-ui";
import { enviarArquivo } from "@/lib/envio";
import { dataCurta } from "@/lib/utils";

function Icone({ tipo }: { tipo: string }) {
  const p = { size: 36, className: "text-zinc-300 dark:text-zinc-600" };
  if (tipo.startsWith("video/")) return <FileVideo {...p} />;
  if (tipo.startsWith("image/")) return <FileImage {...p} />;
  if (tipo.startsWith("font/")) return <Type {...p} />;
  if (tipo === "application/pdf" || tipo.includes("word") || tipo.startsWith("text/")) return <FileText {...p} />;
  return <FileIcon {...p} />;
}

/** Tela Arquivos, ou a versão da página do cliente (com clienteFixo) */
export function Biblioteca({ arquivos, clientes, clienteFixo, pastaFixa, podeEnviar, podeExcluir, ligado }: {
  arquivos: ArquivoVista[];
  clientes: { id: string; nome: string }[];
  clienteFixo?: string;
  pastaFixa?: Pasta;
  podeEnviar: boolean;
  podeExcluir: boolean;
  ligado: boolean;
}) {
  const campo = useRef<HTMLInputElement>(null);
  const [cli, setCli] = useState("");
  const [destino, setDestino] = useState(clientes.length === 1 ? clientes[0].id : "");
  const [pastaEnvio, setPastaEnvio] = useState<Pasta | "">("");
  const [pasta, setPasta] = useState("");
  const [busca, setBusca] = useState("");
  const [andamento, setAndamento] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ erro?: string; aviso?: string }>({});
  const clienteId = clienteFixo ?? destino;

  const vis = arquivos.filter(
    (a) => (!cli || a.clienteId === cli) && (!pasta || a.pasta === pasta) && a.nome.toLowerCase().includes(busca.trim().toLowerCase()),
  );

  async function enviar(escolhidos: FileList | null) {
    const lista = [...(escolhidos ?? [])];
    if (campo.current) campo.current.value = "";
    if (!lista.length) return;
    if (lista.length > MAX_POR_VEZ) return setMsg({ erro: `Envie até ${MAX_POR_VEZ} arquivos por vez.` });
    const problema = lista.map((a) => problemaNoArquivoLivre({ nome: a.name, tamanho: a.size })).find(Boolean);
    if (problema) return setMsg({ erro: problema });

    setMsg({});
    setAndamento(0);
    try {
      const p = await prepararArquivosAction(clienteId, lista.map((a) => ({ nome: a.name, tamanho: a.size })));
      if (!p.valor) return setMsg({ erro: p.erro });
      const total = lista.reduce((s, a) => s + a.size, 0);
      let prontos = 0;
      for (const [i, a] of lista.entries()) {
        await enviarArquivo(p.valor[i].url, a, p.valor[i].tipo, (n) => setAndamento(Math.min(99, Math.round(((prontos + n) / total) * 100))));
        prontos += a.size;
      }
      const r = await registrarArquivosAction(
        clienteId,
        p.valor.map((e, i) => ({ chave: e.chave, nome: lista[i].name, pasta: pastaFixa || pastaEnvio || pastaSugerida(lista[i].name) })),
      );
      setMsg(r.erro ? r : { aviso: lista.length > 1 ? "Arquivos enviados." : "Arquivo enviado." });
    } catch {
      setMsg({ erro: "O envio foi interrompido. Confira a internet e tente de novo." });
    } finally {
      setAndamento(null);
    }
  }

  return (
    <div className={clienteFixo && "p-5"}>
      {podeEnviar && ligado && (
        <Card className="mb-4 p-4">
          <div className="flex flex-wrap items-center gap-3">
            {!clienteFixo && (
              <Select aria-label="Cliente dos arquivos" value={destino} onChange={(e) => setDestino(e.target.value)} className="w-full sm:w-auto">
                <option value="">Escolha o cliente…</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </Select>
            )}
            {!pastaFixa && (
              <Select aria-label="Pasta" value={pastaEnvio} onChange={(e) => setPastaEnvio(e.target.value as Pasta | "")} className="w-full sm:w-auto">
                <option value="">Pasta automática</option>
                {PASTAS.map((p) => <option key={p}>{p}</option>)}
              </Select>
            )}
            <Button type="button" disabled={!clienteId || andamento !== null} onClick={() => campo.current?.click()} className="w-full sm:w-auto">
              <Upload size={16} /> {andamento === null ? "Enviar arquivos" : `Enviando ${andamento}%`}
            </Button>
          </div>
          <input ref={campo} type="file" multiple hidden accept={ACEITOS} onChange={(e) => enviar(e.target.files)} aria-label="Escolher arquivos" />
          {andamento !== null && (
            <div role="progressbar" aria-valuenow={andamento} aria-valuemin={0} aria-valuemax={100} aria-label="Envio dos arquivos" className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div className="h-full rounded-full bg-vinho transition-all dark:bg-brand-400" style={{ width: `${andamento}%` }} />
            </div>
          )}
          <p className="mt-2 text-[11px] text-zinc-500">
            {clienteId ? "Imagem, vídeo, áudio, PDF, Office, fonte, PSD, AI ou ZIP, com até 300 MB cada." : "Escolha o cliente para liberar o envio."}
          </p>
        </Card>
      )}
      {!ligado && <p className="mb-4 text-sm text-zinc-500">O envio de arquivos ainda não foi ligado neste sistema.</p>}
      {msg.erro && <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{msg.erro}</p>}
      {msg.aviso && <p role="status" className="mb-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800 dark:bg-brand-900/40 dark:text-brand-100">{msg.aviso}</p>}

      {!clienteFixo && arquivos.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar arquivo" aria-label="Buscar arquivo" className="pl-9" />
          </div>
          <Select aria-label="Filtrar por cliente" value={cli} onChange={(e) => setCli(e.target.value)}>
            <option value="">Todos os clientes</option>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </Select>
          <Select aria-label="Filtrar por pasta" value={pasta} onChange={(e) => setPasta(e.target.value)}>
            <option value="">Todas as pastas</option>
            {PASTAS.map((p) => <option key={p}>{p}</option>)}
          </Select>
        </div>
      )}

      {vis.length === 0 ? (
        <p className="py-6 text-center text-sm text-zinc-500">{arquivos.length ? "Nenhum arquivo encontrado com esses filtros." : "Nenhum arquivo ainda."}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {vis.map((a) => <li key={a.id}><Cartao arquivo={a} comCliente={!clienteFixo} podeExcluir={podeExcluir} aoErrar={(erro) => setMsg({ erro })} /></li>)}
        </ul>
      )}
    </div>
  );
}

function Cartao({ arquivo: a, comCliente, podeExcluir, aoErrar }: { arquivo: ArquivoVista; comCliente: boolean; podeExcluir: boolean; aoErrar: (m?: string) => void }) {
  const [confirmar, setConfirmar] = useState(false);
  const [pendente, iniciar] = useTransition();

  return (
    <Card className="overflow-hidden">
      <div className="grid h-28 place-items-center bg-zinc-50 dark:bg-zinc-800/50">
        {a.miniatura ? (
          // eslint-disable-next-line @next/next/no-img-element -- endereço temporário e privado do R2
          <img src={a.miniatura} alt="" loading="lazy" className="h-28 w-full object-contain" />
        ) : (
          <Icone tipo={a.tipo} />
        )}
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-medium" title={a.nome}>{a.nome}</p>
        {comCliente && <p className="truncate text-xs text-zinc-500">{a.clienteNome}</p>}
        <p className="truncate text-xs text-zinc-500">{a.pasta} · {tamanhoLegivel(a.tamanho)} · {dataCurta(a.quando.slice(0, 10))}</p>
        <div className="mt-2 flex items-center gap-1">
          <button
            type="button"
            disabled={pendente}
            onClick={() =>
              iniciar(async () => {
                const r = await baixarArquivoAction(a.id);
                aoErrar(r.erro);
                if (r.url) window.location.assign(r.url);
              })
            }
            className="inline-flex items-center gap-1 rounded-lg p-1.5 text-xs text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Download size={14} /> Baixar
          </button>
          {podeExcluir &&
            (confirmar ? (
              <button type="button" disabled={pendente} onClick={() => iniciar(async () => aoErrar((await excluirArquivoAction(a.id)).erro))} className="ml-auto text-xs font-medium text-rose-600">
                {pendente ? "Excluindo…" : "Excluir?"}
              </button>
            ) : (
              <button type="button" onClick={() => setConfirmar(true)} aria-label={`Excluir ${a.nome}`} className="ml-auto p-1.5 text-zinc-400 hover:text-rose-600">
                <Trash2 size={14} />
              </button>
            ))}
        </div>
      </div>
    </Card>
  );
}
