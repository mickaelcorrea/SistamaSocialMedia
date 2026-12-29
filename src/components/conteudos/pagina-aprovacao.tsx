"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { Check, MessageSquare, X, CalendarDays, ShieldCheck } from "lucide-react";
import { ArtePreview, Badge, Button, Card, ClienteLogo, Input, Textarea } from "@/components/ui";
import { enviarSemLimpar, usePronto } from "@/lib/formulario";
import { decidir, decidirBio, type ResultadoDecisao } from "@/app/aprovar/[token]/actions";
import { BioPreview } from "@/components/bio-preview";
import type { BioVista } from "@/lib/bio";
import { NOME_CANAL, type ItemConteudo } from "@/lib/conteudo-ui";
import type { PecaParaCliente } from "@/server/conteudos";
import { cn, dataLonga } from "@/lib/utils";
import { Galeria } from "./galeria";

type Dados = {
  agencia: string;
  cliente: { nome: string; responsavel: string; cor: string; instagram: string };
  bio: (BioVista & { versao: number }) | null;
  expiraEm: string;
  pecas: PecaParaCliente[];
  recentes: { titulo: string; decisao: string; versao: number; quando: string; nome: string }[];
};

const CHAVE_NOME = "pauta:nome-aprovador";
const quando = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

export function PaginaAprovacao({ token, dados }: { token: string; dados: Dados }) {
  // Nome digitado antes neste navegador (o servidor não sabe, então começa vazio)
  const salvo = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return localStorage.getItem(CHAVE_NOME);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const [digitado, setNome] = useState<string | null>(null);
  const nome = digitado ?? salvo ?? dados.cliente.responsavel;

  function guardarNome(v: string) {
    setNome(v);
    try {
      localStorage.setItem(CHAVE_NOME, v);
    } catch {}
  }

  const n = dados.pecas.length;
  const total = n + (dados.bio ? 1 : 0);

  return (
    <div className="min-h-screen bg-creme dark:bg-zinc-950">
      <header className="bg-gradient-to-r from-vinho-escuro to-vinho text-creme">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 px-4 py-4">
          <ClienteLogo nome={dados.cliente.nome} cor={dados.cliente.cor} />
          <div className="flex-1">
            <p className="font-semibold">{dados.cliente.nome}</p>
            <p className="text-xs text-areia/80">Conteúdos preparados por {dados.agencia}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px]">
            <ShieldCheck size={12} /> Link seguro · válido até {dataLonga(dados.expiraEm.slice(0, 10))}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          {total === 0
            ? "Nada aguardando aprovação agora"
            : n === 0
              ? "A bio do Instagram aguarda sua aprovação"
              : `${n} conteúdo${n > 1 ? "s" : ""}${dados.bio ? " e a bio do Instagram" : ""} aguardando sua aprovação`}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Revise cada peça e aprove ou peça ajustes. Sua resposta fica registrada com seu nome, data, horário e versão.
        </p>

        <div className="mt-5 max-w-sm">
          <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400" htmlFor="nome-aprovador">
            Seu nome
          </label>
          <Input id="nome-aprovador" value={nome} onChange={(e) => guardarNome(e.target.value)} placeholder="Como você quer aparecer no registro" />
        </div>

        <div className="mt-6 space-y-6">
          {dados.bio && <BioParaAprovar key={dados.bio.versao} token={token} bio={dados.bio} cliente={dados.cliente} nome={nome} />}
          {dados.pecas.map((p) => (
            <Peca key={`${p.id}-${p.versao}`} token={token} peca={p} cor={dados.cliente.cor} nome={nome} />
          ))}
        </div>

        {dados.recentes.length > 0 && (
          <section className="mt-10">
            <h2 className="text-sm font-semibold">Revisados nos últimos 14 dias</h2>
            <ul className="mt-3 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-[#fffdfa] text-sm dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {dados.recentes.map((r, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                  <span className="flex-1">{r.titulo}</span>
                  <Badge cor={r.decisao === "aprovado" ? "emerald" : "rose"}>
                    {r.decisao === "aprovado" ? "Aprovado" : r.decisao === "reprovado" ? "Reprovado" : "Alteração pedida"}
                  </Badge>
                  <span className="text-xs text-zinc-500">v{r.versao} · {r.nome} · {quando(r.quando)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-10 text-center text-xs text-zinc-400">Você só vê conteúdos de {dados.cliente.nome}. Feito com Pauta.</p>
      </main>
    </div>
  );
}

function BioParaAprovar({ token, bio, cliente, nome }: { token: string; bio: BioVista & { versao: number }; cliente: Dados["cliente"]; nome: string }) {
  const [estado, acao, enviando] = useActionState<ResultadoDecisao, FormData>(decidirBio.bind(null, token), undefined);
  const pronto = usePronto();
  const [pedindo, setPedindo] = useState(false);

  if (estado?.ok) {
    return (
      <Card className="p-5">
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          <Check size={16} className="mr-1 inline" /> Resposta sobre a bio do Instagram registrada (versão {bio.versao}). Obrigado!
        </p>
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden">
      <div className="grid md:grid-cols-2">
        <div className="bg-zinc-100 p-5 dark:bg-zinc-800">
          <BioPreview bio={bio} usuario={cliente.instagram} empresa={cliente.nome} cor={cliente.cor} />
        </div>
        <div className="flex flex-col p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <Badge>Bio</Badge>
            <span>Instagram</span>
            <span className="ml-auto">Versão {bio.versao}</span>
          </div>
          <h2 className="mt-3 text-lg font-semibold">Nova bio do seu Instagram</h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            A prévia mostra como o topo do seu perfil vai ficar. Os números de posts e seguidores não mudam; só o nome, a categoria, a bio e o link.
          </p>
          <form onSubmit={enviarSemLimpar(acao)} className="mt-auto pt-5">
            <input type="hidden" name="versao" value={bio.versao} />
            <input type="hidden" name="nome" value={nome} />
            {estado?.erro && (
              <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{estado.erro}</p>
            )}
            {!pedindo ? (
              <div className="flex flex-wrap gap-2">
                <Button type="submit" name="decisao" value="aprovado" variant="success" disabled={enviando || !pronto}>
                  <Check size={16} /> {enviando ? "Registrando…" : "Aprovar bio"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setPedindo(true)}>
                  <MessageSquare size={16} /> Pedir alteração
                </Button>
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400" htmlFor="c-bio">O que você gostaria de mudar na bio?</label>
                <Textarea id="c-bio" name="comentario" rows={3} required autoFocus />
                <input type="hidden" name="decisao" value="alteracao" />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="submit" disabled={enviando || !pronto}>{enviando ? "Enviando…" : "Enviar pedido de alteração"}</Button>
                  <Button type="button" variant="ghost" onClick={() => setPedindo(false)}>Cancelar</Button>
                </div>
              </div>
            )}
            {!nome.trim() && <p className="mt-2 text-xs text-amber-700">Preencha seu nome acima antes de responder.</p>}
          </form>
        </div>
      </div>
    </Card>
  );
}

function Peca({ token, peca, cor, nome }: { token: string; peca: PecaParaCliente; cor: string; nome: string }) {
  const [estado, acao, enviando] = useActionState<ResultadoDecisao, FormData>(decidir.bind(null, token), undefined);
  const pronto = usePronto();
  const [modo, setModo] = useState<"botoes" | "alteracao" | "reprovado">("botoes");
  const d = peca.dados;

  if (estado?.ok) {
    return (
      <Card className="p-5">
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          <Check size={16} className="mr-1 inline" /> Resposta registrada para “{d.titulo}” (versão {peca.versao}). Obrigado!
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className={cn("grid", peca.midias.length > 0 ? "md:grid-cols-2" : "md:grid-cols-[280px_1fr]")}>
        {peca.midias.length > 0 ? (
          <Galeria midias={peca.midias} className="rounded-none" />
        ) : (
          <ArtePreview cor={cor} titulo={d.titulo} formato={d.formato} className="rounded-none md:aspect-auto md:h-full md:min-h-72" />
        )}
        <div className="flex flex-col p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <Badge>{d.formato}</Badge>
            <span>{NOME_CANAL[d.canal] ?? d.canal}</span>
            {d.data && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={12} /> {dataLonga(d.data)}{d.hora ? ` às ${d.hora}` : ""}
              </span>
            )}
            <span className="ml-auto">Versão {peca.versao}</span>
          </div>
          <h2 className="mt-3 text-lg font-semibold">{d.titulo}</h2>
          <p className="mt-2 whitespace-pre-line text-sm text-zinc-700 dark:text-zinc-300">{d.legenda || "Sem legenda."}</p>
          {d.cta && <p className="mt-2 text-sm font-medium">{d.cta}</p>}
          {d.hashtags && <p className="mt-2 text-sm text-vinho dark:text-brand-300">{d.hashtags}</p>}

          {peca.comentarios.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {peca.comentarios.map((c, i) => (
                <li key={i} className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                  <strong>{c.autor}:</strong> “{c.texto}”
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={enviarSemLimpar(acao)} className="mt-auto pt-5">
            <input type="hidden" name="conteudoId" value={peca.id} />
            <input type="hidden" name="versao" value={peca.versao} />
            <input type="hidden" name="nome" value={nome} />
            {estado?.erro && (
              <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{estado.erro}</p>
            )}
            {modo === "botoes" ? (
              <div className="flex flex-wrap gap-2">
                <Button type="submit" name="decisao" value="aprovado" variant="success" disabled={enviando || !pronto}>
                  <Check size={16} /> {enviando ? "Registrando…" : "Aprovar"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setModo("alteracao")}>
                  <MessageSquare size={16} /> Pedir alteração
                </Button>
                <Button type="button" variant="ghost" onClick={() => setModo("reprovado")}>
                  <X size={16} /> Reprovar
                </Button>
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400" htmlFor={`c-${peca.id}`}>
                  {modo === "alteracao" ? "O que você gostaria de ajustar?" : "Por que esta peça não serve?"}
                </label>
                <Textarea id={`c-${peca.id}`} name="comentario" rows={3} required autoFocus />
                <input type="hidden" name="decisao" value={modo} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="submit" variant={modo === "reprovado" ? "danger" : "primary"} disabled={enviando || !pronto}>
                    {enviando ? "Enviando…" : modo === "alteracao" ? "Enviar pedido de alteração" : "Reprovar"}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setModo("botoes")}>Cancelar</Button>
                </div>
              </div>
            )}
            {!nome.trim() && <p className={cn("mt-2 text-xs text-amber-700")}>Preencha seu nome acima antes de responder.</p>}
          </form>
        </div>
      </div>
    </Card>
  );
}

export type { ItemConteudo };
