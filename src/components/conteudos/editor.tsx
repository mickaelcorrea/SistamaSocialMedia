"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { usePronto } from "@/lib/formulario";
import type { DadosEnvio } from "@/lib/whatsapp";
import { ArrowLeft, Send, Trash2, Plus, X, History, CheckCircle2, MessageSquare, AlertTriangle, MessageCircle } from "lucide-react";
import { Badge, Button, Card, CardHeader, Input, Select, Textarea } from "@/components/ui";
import {
  abrirEnvioAction, comentarAction, enviarAction, excluirConteudoAction, mudarStatusAction, salvarConteudo, type Resultado,
} from "@/app/(app)/conteudos/actions";
import { STATUS_INFO, NOME_CANAL, infoStatus } from "@/lib/conteudo-ui";
import type { ConteudoVisivel, ItemChecklist, StatusConteudo } from "@/db/schema";
import type { MidiaVista } from "@/lib/midia";
import { AnexosMidia, anexarArquivos, type Guardado } from "./anexos";
import { JanelaWhats } from "./whatsapp";
import { Galeria } from "./galeria";
import { cn } from "@/lib/utils";

const FORMATOS = ["Post", "Carrossel", "Reels", "Stories", "Vídeo", "Artigo"];
const CHECKLIST_PADRAO: ItemChecklist[] = [
  { item: "Roteiro / texto", feito: false },
  { item: "Arte ou vídeo", feito: false },
  { item: "Revisão interna", feito: false },
];

export type EditorDados = {
  id?: string;
  clienteId: string;
  titulo: string;
  formato: string;
  canal: string;
  data: string;
  hora: string;
  pilar: string;
  funil: string;
  legenda: string;
  hashtags: string;
  cta: string;
  responsavelId: string;
  status: StatusConteudo;
  versao: number;
  versaoEnviada: number | null;
  checklist: ItemChecklist[];
  midias: MidiaVista[];
};

export type Historico = {
  versoes: { numero: number; autor: string | null; quando: string; dados: Omit<ConteudoVisivel, "midias">; midias: MidiaVista[] }[];
  comentarios: { id: string; autorNome: string; texto: string; interno: boolean; versao: number; quando: string }[];
  decisoes: { id: string; decisao: string; nome: string; origem: string; versao: number; comentario: string; quando: string }[];
};

type Opcoes = {
  clientes: { id: string; nome: string; cor: string; pilares: string[] }[];
  membros: { id: string; nome: string }[];
  podeEditar: boolean;
  podeExcluir: boolean;
  podeAnexar: boolean;
};

const quando = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

export function EditorConteudo({ inicial, historico, opcoes, chegada }: { inicial: EditorDados; chegada?: Resultado; historico?: Historico; opcoes: Opcoes }) {
  const id = inicial.id;
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [salvando, salvar] = useTransition();
  const [guardados, setGuardados] = useState<Guardado[]>([]);
  const [enviandoNovo, setEnviandoNovo] = useState<number | null>(null);
  const [criado, setCriado] = useState<string>();
  const [envio, setEnvio] = useState<DadosEnvio>();
  const pronto = usePronto();
  const [clienteId, setClienteId] = useState(inicial.clienteId);
  const [titulo, setTitulo] = useState(inicial.titulo);
  const [formato, setFormato] = useState(inicial.formato);
  const [legenda, setLegenda] = useState(inicial.legenda);
  const [checklist, setChecklist] = useState<ItemChecklist[]>(id ? inicial.checklist : CHECKLIST_PADRAO);
  const [novoItem, setNovoItem] = useState("");
  const [comentario, setComentario] = useState("");
  const [msg, setMsg] = useState<Resultado>(chegada);
  const [pendente, iniciar] = useTransition();
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  const cli = opcoes.clientes.find((c) => c.id === clienteId);
  const st = infoStatus(inicial.status);
  const comCliente = ["aguardando", "aprovado", "agendado"].includes(inicial.status);
  const ro = !opcoes.podeEditar;

  function mostrar(r: Resultado) {
    setMsg(r);
    if (r?.envio) setEnvio(r.envio);
    if (r?.erro) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function rodar(fn: () => Promise<Resultado>) {
    iniciar(async () => mostrar(await fn()));
  }

  function aoEnviarFormulario(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const mandar = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "aprovacao";
    setMsg(undefined);
    salvar(async () => {
      if (id) return mostrar(await salvarConteudo(id, undefined, dados));
      const r = await salvarConteudo(null, undefined, dados);
      if (!r?.criado) return mostrar(r);
      await depoisDeCriar(r.criado, mandar);
    });
  }

  // O conteúdo já existe: daqui em diante um erro leva para a tela dele, sem criar outro
  async function depoisDeCriar(novo: string, mandar: boolean) {
    if (guardados.length) {
      setEnviandoNovo(0);
      const r = await anexarArquivos(novo, guardados.map((g) => g.arquivo), setEnviandoNovo);
      setEnviandoNovo(null);
      if (r?.erro) return router.push(`/conteudos/${novo}?aviso=arquivo`);
    }
    if (!mandar) return router.push(`/conteudos/${novo}?aviso=criado`);
    const r = await enviarAction(novo).catch((): Resultado => ({ erro: "rede" }));
    if (!r?.envio) return router.push(`/conteudos/${novo}?aviso=${r?.erro ? "envio" : "enviado"}`);
    setCriado(novo);
    setEnvio(r.envio);
  }

  // Salva antes o que está na tela, para o cliente não receber um texto antigo
  function mandarParaAprovacao(conteudo: string) {
    if (!form.current?.reportValidity()) return;
    const dados = new FormData(form.current);
    rodar(async () => {
      const r = await salvarConteudo(conteudo, undefined, dados);
      return r?.erro ? r : enviarAction(conteudo);
    });
  }

  return (
    <>
      {envio && (
        <JanelaWhats
          dados={envio}
          aoFechar={() => {
            setEnvio(undefined);
            if (criado) router.push(`/conteudos/${criado}?aviso=enviado`);
          }}
        />
      )}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link href="/conteudos" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
          <ArrowLeft size={16} /> Conteúdos
        </Link>
        {id && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {opcoes.podeEditar && (
              <Select
                aria-label="Mudar status"
                value={inicial.status}
                disabled={pendente}
                onChange={(e) => rodar(() => mudarStatusAction(id, e.target.value as StatusConteudo))}
              >
                {STATUS_INFO.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </Select>
            )}
            {opcoes.podeEditar && !comCliente && (
              <Button disabled={pendente || !pronto} onClick={() => mandarParaAprovacao(id)}>
                <Send size={14} /> {pendente ? "Enviando…" : "Enviar para aprovação"}
              </Button>
            )}
            {opcoes.podeEditar && inicial.status === "aguardando" && (
              <Button variant="success" disabled={pendente} onClick={() => rodar(() => abrirEnvioAction(id))}>
                <MessageCircle size={14} /> Enviar pelo WhatsApp
              </Button>
            )}
            {opcoes.podeExcluir &&
              (confirmarExclusao ? (
                <span className="flex items-center gap-2 rounded-lg bg-rose-50 px-2 py-1 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                  Excluir de vez?
                  <Button size="sm" variant="danger" disabled={pendente} onClick={() => rodar(() => excluirConteudoAction(id))}>Sim</Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmarExclusao(false)}>Não</Button>
                </span>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => setConfirmarExclusao(true)}>
                  <Trash2 size={14} /> Excluir
                </Button>
              ))}
          </div>
        )}
      </div>

      {msg?.erro && (
        <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          {msg.erro}
        </p>
      )}
      {msg?.aviso && (
        <p role="status" className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
          {msg.aviso}
        </p>
      )}

      <form ref={form} onSubmit={aoEnviarFormulario} className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge cor={st.cor}>{st.label}</Badge>
              {id && <Badge>Versão {inicial.versao}</Badge>}
              {inicial.versaoEnviada && inicial.versaoEnviada !== inicial.versao && (
                <Badge cor="amber">Cliente viu a versão {inicial.versaoEnviada}</Badge>
              )}
              {inicial.status === "aprovado" && <Badge cor="emerald"><CheckCircle2 size={12} /> Aprovado pelo cliente</Badge>}
            </div>
            {comCliente && opcoes.podeEditar && (
              <p className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                Este conteúdo já está com o cliente. Se mudar título, texto, data, formato ou mídia, nasce uma versão nova e ela volta para aprovação.
              </p>
            )}
            <input
              name="titulo"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              readOnly={ro}
              required
              minLength={2}
              placeholder="Título do conteúdo"
              aria-label="Título"
              className={cn("h-11 w-full bg-transparent text-xl font-semibold outline-none placeholder:text-zinc-300 dark:placeholder:text-zinc-600", msg?.campos?.titulo && "text-rose-700")}
            />
            {msg?.campos?.titulo && <p className="text-xs text-rose-600">{msg.campos.titulo}</p>}
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Campo rotulo="Cliente" erro={msg?.campos?.clienteId}>
                <Select name="clienteId" value={clienteId} onChange={(e) => setClienteId(e.target.value)} disabled={ro || !!id} className="w-full" required>
                  <option value="">Escolha…</option>
                  {opcoes.clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </Select>
                {id && <input type="hidden" name="clienteId" value={clienteId} />}
              </Campo>
              <Campo rotulo="Formato">
                <Select name="formato" value={formato} onChange={(e) => setFormato(e.target.value)} disabled={ro} className="w-full">
                  {FORMATOS.map((f) => <option key={f}>{f}</option>)}
                </Select>
              </Campo>
              <Campo rotulo="Rede social">
                <Select name="canal" defaultValue={inicial.canal} disabled={ro} className="w-full">
                  {Object.entries(NOME_CANAL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Campo>
              <Campo rotulo="Data" erro={msg?.campos?.data}>
                <Input name="data" type="date" defaultValue={inicial.data} readOnly={ro} />
              </Campo>
              <Campo rotulo="Horário">
                <Input name="hora" type="time" defaultValue={inicial.hora} readOnly={ro} />
              </Campo>
              <Campo rotulo="Etapa do funil">
                <Select name="funil" defaultValue={inicial.funil} disabled={ro} className="w-full">
                  <option>Topo</option><option>Meio</option><option>Fundo</option>
                </Select>
              </Campo>
              <Campo rotulo="Pilar editorial">
                <Select name="pilar" defaultValue={inicial.pilar} disabled={ro} className="w-full">
                  <option value="">Nenhum</option>
                  {(cli?.pilares ?? []).map((p) => <option key={p}>{p}</option>)}
                  {inicial.pilar && !(cli?.pilares ?? []).includes(inicial.pilar) && <option>{inicial.pilar}</option>}
                </Select>
              </Campo>
              <Campo rotulo="Responsável">
                <Select name="responsavelId" defaultValue={inicial.responsavelId} disabled={ro} className="w-full">
                  <option value="">Ninguém</option>
                  {opcoes.membros.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                </Select>
              </Campo>
              {!id && (
                <Campo rotulo="Começa em">
                  <Select name="status" defaultValue="ideia" className="w-full">
                    {STATUS_INFO.filter((s) => ["ideia", "planejamento", "producao", "revisao"].includes(s.id)).map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </Select>
                </Campo>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Texto" sub="É isso que o cliente vê na aprovação" />
            <div className="space-y-4 p-5">
              <Campo rotulo="Legenda / roteiro" erro={msg?.campos?.legenda}>
                <Textarea name="legenda" rows={7} value={legenda} onChange={(e) => setLegenda(e.target.value)} readOnly={ro} placeholder="Escreva a legenda ou o roteiro…" />
                <p className={cn("mt-1 text-right text-[11px]", legenda.length > 2200 ? "text-rose-600" : "text-zinc-400")}>{legenda.length}/2200</p>
              </Campo>
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo rotulo="Chamada para ação (CTA)">
                  <Input name="cta" defaultValue={inicial.cta} readOnly={ro} />
                </Campo>
                <Campo rotulo="Hashtags">
                  <Input name="hashtags" defaultValue={inicial.hashtags} readOnly={ro} />
                </Campo>
              </div>
            </div>
          </Card>

          <AnexosMidia
            conteudoId={id}
            midias={inicial.midias}
            podeEditar={opcoes.podeEditar}
            ligado={opcoes.podeAnexar}
            previa={{ cor: cli?.cor ?? "bg-vinho", titulo: titulo || "Sem título", formato }}
            aoTerminar={mostrar}
            guardados={guardados}
            aoGuardar={setGuardados}
            enviandoNovo={enviandoNovo}
          />

          {opcoes.podeEditar && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="submit" value="salvar" variant={id ? "primary" : "secondary"} disabled={salvando || !pronto || !!criado}>{salvando ? "Salvando…" : id ? "Salvar alterações" : "Só criar"}</Button>
              {!id && (
                <Button type="submit" value="aprovacao" disabled={salvando || !pronto || !!criado}>
                  <Send size={14} /> {salvando ? "Enviando…" : "Criar e enviar para aprovação"}
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Checklist de produção" />
            <ul className="space-y-1 p-3">
              {checklist.map((item, i) => (
                <li key={i} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800">
                  <input type="hidden" name="checklistItem" value={item.item} />
                  <input
                    type="checkbox"
                    name="checklistFeito"
                    value={String(i)}
                    checked={item.feito}
                    disabled={ro}
                    aria-label={item.item}
                    onChange={() => setChecklist((l) => l.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)))}
                    className="h-4 w-4 accent-vinho"
                  />
                  <span className={cn("flex-1 text-sm", item.feito && "text-zinc-400 line-through")}>{item.item}</span>
                  {!ro && (
                    <button type="button" aria-label={`Remover ${item.item}`} onClick={() => setChecklist((l) => l.filter((_, j) => j !== i))} className="text-zinc-400 hover:text-rose-600">
                      <X size={14} />
                    </button>
                  )}
                </li>
              ))}
              {!ro && (
                <li className="flex gap-2 px-2 pt-2">
                  <Input
                    value={novoItem}
                    onChange={(e) => setNovoItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (novoItem.trim()) setChecklist((l) => [...l, { item: novoItem.trim(), feito: false }]);
                        setNovoItem("");
                      }
                    }}
                    placeholder="Novo item"
                    className="h-8"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    aria-label="Adicionar item"
                    onClick={() => {
                      if (novoItem.trim()) setChecklist((l) => [...l, { item: novoItem.trim(), feito: false }]);
                      setNovoItem("");
                    }}
                  >
                    <Plus size={14} />
                  </Button>
                </li>
              )}
            </ul>
            {id && !ro && <p className="px-5 pb-3 text-[11px] text-zinc-400">Clique em salvar para gravar o checklist.</p>}
          </Card>

          {id && historico && (
            <>
              <Card>
                <CardHeader title="Comentários" sub="Os internos não aparecem para o cliente" />
                <ul className="space-y-3 p-5">
                  {historico.comentarios.length === 0 && <li className="text-sm text-zinc-500">Nenhum comentário ainda.</li>}
                  {historico.comentarios.map((m) => (
                    <li key={m.id} className={cn("rounded-lg p-3 text-sm", m.interno ? "bg-zinc-50 dark:bg-zinc-800/60" : "bg-amber-50 dark:bg-amber-950/40")}>
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium">{m.autorNome}</span>
                        <Badge cor={m.interno ? "zinc" : "amber"}>{m.interno ? "interno" : "cliente"}</Badge>
                        <span className="text-zinc-400">v{m.versao}</span>
                        <span className="ml-auto text-zinc-400">{quando(m.quando)}</span>
                      </div>
                      <p className="whitespace-pre-line">{m.texto}</p>
                    </li>
                  ))}
                  <li>
                    <Textarea rows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Comentário para a equipe…" aria-label="Novo comentário interno" />
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={pendente || !comentario.trim()}
                        onClick={() =>
                          rodar(async () => {
                            const r = await comentarAction(id, comentario);
                            if (!r?.erro) setComentario("");
                            return r;
                          })
                        }
                      >
                        <MessageSquare size={14} /> Comentar
                      </Button>
                    </div>
                  </li>
                </ul>
              </Card>

              <Card>
                <CardHeader title="Aprovações" sub="Quem decidiu, quando e sobre qual versão" />
                <ul className="space-y-2 p-5 text-sm">
                  {historico.decisoes.length === 0 && <li className="text-zinc-500">Ainda sem decisão do cliente.</li>}
                  {historico.decisoes.map((d) => (
                    <li key={d.id} className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge cor={d.decisao === "aprovado" ? "emerald" : "rose"}>
                          {d.decisao === "aprovado" ? "Aprovou" : d.decisao === "reprovado" ? "Reprovou" : "Pediu alteração"}
                        </Badge>
                        <span className="font-medium">{d.nome}</span>
                        <span className="text-xs text-zinc-400">v{d.versao} · {quando(d.quando)}{d.origem === "equipe" ? " · pela equipe" : ""}</span>
                      </div>
                      {d.comentario && d.origem === "link" && <p className="mt-1 text-zinc-600 dark:text-zinc-400">“{d.comentario}”</p>}
                    </li>
                  ))}
                </ul>
              </Card>

              <Card>
                <CardHeader title="Versões enviadas ao cliente" />
                <ul className="space-y-3 p-5 text-sm">
                  {historico.versoes.length === 0 && <li className="text-zinc-500">Ainda não foi enviado.</li>}
                  {historico.versoes.map((v) => (
                    <li key={v.numero}>
                      <details className="group">
                        <summary className="flex cursor-pointer list-none items-start gap-3">
                          <History size={16} className="mt-0.5 text-zinc-400" />
                          <span className="flex-1">
                            <span className="font-medium">Versão {v.numero}</span>
                            <span className="block text-xs text-zinc-500">{v.autor ?? "Equipe"} · {quando(v.quando)}</span>
                          </span>
                          <span className="text-xs text-vinho group-open:hidden dark:text-brand-300">ver</span>
                        </summary>
                        <div className="mt-2 rounded-lg bg-zinc-50 p-3 text-xs dark:bg-zinc-800/60">
                          <p className="font-medium">{v.dados.titulo}</p>
                          <p className="text-zinc-500">{v.dados.formato} · {NOME_CANAL[v.dados.canal] ?? v.dados.canal} · {v.dados.data ?? "sem data"} {v.dados.hora ?? ""}</p>
                          {v.midias.length > 0 && <Galeria midias={v.midias} className="mt-2" />}
                          <p className="mt-2 whitespace-pre-line">{v.dados.legenda || "Sem legenda"}</p>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}
        </div>
      </form>
    </>
  );
}

function Campo({ rotulo, erro, children }: { rotulo: string; erro?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">{rotulo}</span>
      {children}
      {erro && <span className="mt-1 block text-xs text-rose-600">{erro}</span>}
    </label>
  );
}
