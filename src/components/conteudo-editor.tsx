"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft, Send, Copy, Trash2, Sparkles, Paperclip, Link2, History, CheckCircle2, Lock, Upload,
} from "lucide-react";
import {
  ArtePreview, Avatar, Badge, Button, Card, CardHeader, Input, Label, Select, StatusBadge, Textarea,
} from "./ui";
import {
  STATUS, clientes, usuarios, getCliente, type Conteudo, type StatusConteudo, type Formato, type Canal,
} from "@/lib/mock";
import { cn, CANAL_LABEL } from "@/lib/utils";

const FORMATOS: Formato[] = ["Post", "Carrossel", "Reels", "Stories", "Vídeo", "Artigo"];

const VAZIO: Conteudo = {
  id: "novo",
  clienteId: "c1",
  titulo: "",
  formato: "Post",
  canal: "instagram",
  data: "2026-12-15",
  hora: "12:00",
  status: "ideia",
  pilar: "",
  funil: "Topo",
  legenda: "",
  hashtags: "",
  cta: "",
  responsavelId: "u2",
  versao: 1,
  comentarios: [],
  checklist: [
    { item: "Roteiro / texto", feito: false },
    { item: "Arte ou vídeo", feito: false },
    { item: "Revisão interna", feito: false },
  ],
};

export function ConteudoEditor({ inicial }: { inicial?: Conteudo }) {
  const router = useRouter();
  const novo = !inicial;
  const [c, setC] = useState<Conteudo>(inicial ?? VAZIO);
  const [comentario, setComentario] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);
  const cli = getCliente(c.clienteId)!;
  const travado = c.status === "aprovado" || c.status === "agendado";

  const set = <K extends keyof Conteudo>(k: K, v: Conteudo[K]) => setC((x) => ({ ...x, [k]: v }));

  function avisar(t: string) {
    setToast(t);
    setTimeout(() => setToast(null), 3500);
  }

  function enviarAprovacao() {
    setC((x) => ({ ...x, status: "aguardando" }));
    avisar(`Enviado para aprovação de ${cli.responsavel}. O link foi gerado e o cliente será notificado.`);
  }

  function editarAprovado() {
    setC((x) => ({ ...x, status: "revisao", versao: x.versao + 1 }));
    avisar(`Versão ${c.versao + 1} criada. Ela precisará de uma nova aprovação do cliente.`);
  }

  function gerarLegenda() {
    setGerando(true);
    setTimeout(() => {
      set(
        "legenda",
        `${c.titulo || "Novidade chegando"} ✨\n\nPensado especialmente para quem ${cli.briefing.publico.toLowerCase().replace(/\.$/, "")}. ${cli.briefing.diferenciais}\n\nConta pra gente nos comentários o que você achou!`,
      );
      set("cta", c.cta || "Comente e marque um amigo");
      setGerando(false);
    }, 900);
  }

  function addComentario(interno: boolean) {
    if (!comentario.trim()) return;
    set("comentarios", [...c.comentarios, { autor: "Mariana Costa", texto: comentario, quando: "agora", interno }]);
    setComentario("");
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link href="/conteudos" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
          <ArrowLeft size={16} /> Conteúdos
        </Link>
        <div className="ml-auto flex flex-wrap gap-2">
          {!novo && (
            <>
              <Button variant="ghost" size="sm" onClick={() => avisar("Conteúdo duplicado como rascunho.")}><Copy size={14} /> Duplicar</Button>
              <Button variant="ghost" size="sm" onClick={() => router.push("/conteudos")}><Trash2 size={14} /> Excluir</Button>
            </>
          )}
          {travado ? (
            <Button variant="secondary" onClick={editarAprovado}><Lock size={14} /> Editar (gera nova versão)</Button>
          ) : (
            <Button variant="secondary" onClick={() => avisar("Alterações salvas.")}>Salvar</Button>
          )}
          {!travado && c.status !== "aguardando" && (
            <Button onClick={enviarAprovacao}><Send size={14} /> Enviar para aprovação</Button>
          )}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg dark:bg-white dark:text-zinc-900">
          {toast}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <StatusBadge status={c.status} />
              <Badge>Versão {c.versao}</Badge>
              {travado && <Badge cor="emerald"><CheckCircle2 size={12} /> Aprovado pelo cliente</Badge>}
            </div>
            <input
              value={c.titulo}
              onChange={(e) => set("titulo", e.target.value)}
              placeholder="Título do conteúdo"
              disabled={travado}
              className="h-11 w-full bg-transparent text-xl font-semibold outline-none placeholder:text-zinc-300 dark:placeholder:text-zinc-600"
            />
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <Label>Cliente</Label>
                <Select value={c.clienteId} onChange={(e) => set("clienteId", e.target.value)} disabled={travado} className="w-full">
                  {clientes.map((x) => <option key={x.id} value={x.id}>{x.empresa}</option>)}
                </Select>
              </div>
              <div>
                <Label>Formato</Label>
                <Select value={c.formato} onChange={(e) => set("formato", e.target.value as Formato)} disabled={travado} className="w-full">
                  {FORMATOS.map((f) => <option key={f}>{f}</option>)}
                </Select>
              </div>
              <div>
                <Label>Rede social</Label>
                <Select value={c.canal} onChange={(e) => set("canal", e.target.value as Canal)} disabled={travado} className="w-full">
                  {Object.entries(CANAL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </div>
              <div>
                <Label>Data</Label>
                <Input type="date" value={c.data} onChange={(e) => set("data", e.target.value)} disabled={travado} />
              </div>
              <div>
                <Label>Horário</Label>
                <Input type="time" value={c.hora} onChange={(e) => set("hora", e.target.value)} disabled={travado} />
              </div>
              <div>
                <Label>Etapa do funil</Label>
                <Select value={c.funil} onChange={(e) => set("funil", e.target.value as Conteudo["funil"])} disabled={travado} className="w-full">
                  <option>Topo</option><option>Meio</option><option>Fundo</option>
                </Select>
              </div>
              <div>
                <Label>Pilar editorial</Label>
                <Select value={c.pilar} onChange={(e) => set("pilar", e.target.value)} disabled={travado} className="w-full">
                  <option value="">Selecione</option>
                  {cli.briefing.pilares.map((p) => <option key={p}>{p}</option>)}
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={c.status} onChange={(e) => set("status", e.target.value as StatusConteudo)} className="w-full">
                  {STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </Select>
              </div>
              <div>
                <Label>Responsável</Label>
                <Select value={c.responsavelId} onChange={(e) => set("responsavelId", e.target.value)} className="w-full">
                  {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
                </Select>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Texto"
              action={
                <Button variant="secondary" size="sm" onClick={gerarLegenda} disabled={gerando || travado}>
                  <Sparkles size={14} /> {gerando ? "Gerando…" : "Gerar com IA"}
                </Button>
              }
            />
            <div className="space-y-4 p-5">
              <div>
                <Label>Legenda / roteiro</Label>
                <Textarea rows={6} value={c.legenda} onChange={(e) => set("legenda", e.target.value)} disabled={travado} placeholder="Escreva a legenda ou o roteiro…" />
                <p className="mt-1 text-right text-[11px] text-zinc-400">{c.legenda.length}/2200</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>CTA</Label>
                  <Input value={c.cta} onChange={(e) => set("cta", e.target.value)} disabled={travado} />
                </div>
                <div>
                  <Label>Hashtags</Label>
                  <Input value={c.hashtags} onChange={(e) => set("hashtags", e.target.value)} disabled={travado} />
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Mídia e anexos" />
            <div className="grid gap-4 p-5 sm:grid-cols-[180px_1fr]">
              <ArtePreview cor={cli.cor} titulo={c.titulo || "Sem título"} formato={c.formato} />
              <div className="space-y-2">
                <button className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-zinc-200 py-6 text-sm text-zinc-500 hover:border-brand-300 dark:border-zinc-700">
                  <Upload size={16} /> Arraste imagens, vídeos ou PDFs aqui
                </button>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm"><Paperclip size={14} /> Anexar da biblioteca</Button>
                  <Button variant="secondary" size="sm"><Link2 size={14} /> Link do Canva</Button>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Checklist de produção" />
            <ul className="space-y-1 p-3">
              {c.checklist.map((item, i) => (
                <li key={item.item}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800">
                    <input
                      type="checkbox"
                      checked={item.feito}
                      onChange={() =>
                        set("checklist", c.checklist.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)))
                      }
                      className="h-4 w-4 accent-brand-600"
                    />
                    <span className={cn(item.feito && "text-zinc-400 line-through")}>{item.item}</span>
                  </label>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Comentários" sub="Internos não aparecem para o cliente" />
            <ul className="space-y-3 p-5">
              {c.comentarios.length === 0 && <li className="text-sm text-zinc-500">Nenhum comentário ainda.</li>}
              {c.comentarios.map((m, i) => (
                <li key={i} className={cn("rounded-lg p-3 text-sm", m.interno ? "bg-zinc-50 dark:bg-zinc-800/60" : "bg-amber-50 dark:bg-amber-950/40")}>
                  <div className="mb-1 flex items-center gap-2 text-xs">
                    <span className="font-medium">{m.autor}</span>
                    <Badge cor={m.interno ? "zinc" : "amber"}>{m.interno ? "interno" : "cliente"}</Badge>
                    <span className="ml-auto text-zinc-400">{m.quando}</span>
                  </div>
                  {m.texto}
                </li>
              ))}
              <li>
                <Textarea rows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Escreva um comentário…" />
                <div className="mt-2 flex justify-end gap-2">
                  <Button size="sm" variant="secondary" onClick={() => addComentario(true)}>Comentário interno</Button>
                </div>
              </li>
            </ul>
          </Card>

          <Card>
            <CardHeader title="Histórico de versões" />
            <ul className="space-y-3 p-5 text-sm">
              {Array.from({ length: c.versao }, (_, i) => c.versao - i).map((v) => (
                <li key={v} className="flex items-start gap-3">
                  <History size={16} className="mt-0.5 text-zinc-400" />
                  <div>
                    <p className="font-medium">Versão {v} {v === c.versao && <span className="text-xs font-normal text-zinc-500">(atual)</span>}</p>
                    <p className="text-xs text-zinc-500">
                      {v === c.versao ? "Editada por Mariana Costa" : v === 1 ? "Criada por Lucas Andrade" : "Revisada por Bianca Rocha"}
                    </p>
                  </div>
                  {v < c.versao && <button className="ml-auto text-xs text-brand-600 dark:text-brand-300">Comparar</button>}
                </li>
              ))}
              {travado && (
                <li className="flex items-center gap-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <Avatar iniciais={cli.responsavel.slice(0, 2).toUpperCase()} cor={cli.cor} size="sm" />
                  Versão {c.versao} aprovada por {cli.responsavel} em 07/12 às 16:42
                </li>
              )}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
