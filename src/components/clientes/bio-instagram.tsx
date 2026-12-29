"use client";

import { useState, useTransition } from "react";
import { Send } from "lucide-react";
import { Badge, Button, Input, Textarea } from "@/components/ui";
import { BioPreview } from "@/components/bio-preview";
import { salvarBioAction } from "@/app/(app)/clientes/[id]/bio-actions";
import { LIMITES_BIO, ROTULO_BIO, type BioVista } from "@/lib/bio";

export type BioAgencia = BioVista & {
  status: string; versao: number;
  decisaoNome: string | null; decisaoComentario: string | null; decisaoVersao: number | null; decididoEm: string | null;
};

const quando = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/** A equipe escreve a bio vendo a prévia e manda para o cliente aprovar no link de aprovação */
export function BioInstagram({ clienteId, empresa, usuario, cor, bio, podeEditar }: {
  clienteId: string; empresa: string; usuario: string; cor: string; bio: BioAgencia | null; podeEditar: boolean;
}) {
  const [v, setV] = useState<BioVista>({ nome: bio?.nome ?? empresa, categoria: bio?.categoria ?? "", texto: bio?.texto ?? "", link: bio?.link ?? "" });
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const [ocupado, iniciar] = useTransition();
  const mudou = !bio || (["nome", "categoria", "texto", "link"] as const).some((k) => bio[k] !== v[k]);
  const status = bio ? ROTULO_BIO[bio.status] : null;

  const salvar = (enviar: boolean) =>
    iniciar(async () => {
      const r = await salvarBioAction(clienteId, v, enviar);
      setMsg(r.erro ? { erro: r.erro } : { ok: enviar ? "Enviada. O cliente vê a bio no link de aprovação dele." : "Bio salva." });
    });

  const contador = (atual: number, max: number) => (
    <span className={atual > max ? "text-rose-600" : "text-zinc-400"}>{atual}/{max}</span>
  );

  return (
    <div className="grid gap-6 p-5 lg:grid-cols-[1fr_auto]">
      <div className="min-w-0 space-y-3">
        {status && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge cor={status.cor}>{status.label}</Badge>
            <span className="text-zinc-500">versão {bio!.versao}</span>
          </div>
        )}
        {bio?.decididoEm && bio.decisaoNome && (
          <p className={`rounded-lg px-3 py-2 text-sm ${bio.status === "alteracao" ? "bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200" : "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"}`}>
            <strong>{bio.decisaoNome}</strong> {bio.decisaoComentario ? "pediu alteração" : "aprovou"} a versão {bio.decisaoVersao} em {quando(bio.decididoEm)}
            {bio.decisaoComentario && <>: “{bio.decisaoComentario}”</>}
          </p>
        )}
        {podeEditar ? (
          <>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              <span className="flex justify-between">Nome no perfil {contador(v.nome.length, LIMITES_BIO.nome)}</span>
              <Input value={v.nome} maxLength={LIMITES_BIO.nome} onChange={(e) => setV({ ...v, nome: e.target.value })} className="mt-1.5 font-normal" />
            </label>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Categoria (opcional)
              <Input value={v.categoria} maxLength={LIMITES_BIO.categoria} placeholder="Ex.: Cafeteria" onChange={(e) => setV({ ...v, categoria: e.target.value })} className="mt-1.5 font-normal" />
            </label>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              <span className="flex justify-between">Bio {contador(v.texto.length, LIMITES_BIO.texto)}</span>
              <Textarea value={v.texto} rows={5} maxLength={LIMITES_BIO.texto} placeholder={"☕ Café especial em Tubarão\n📍 Rua Exemplo, 123\n👇 Peça pelo WhatsApp"} onChange={(e) => setV({ ...v, texto: e.target.value })} className="mt-1.5 font-normal" />
            </label>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Link (opcional)
              <Input value={v.link} inputMode="url" placeholder="site.com.br" onChange={(e) => setV({ ...v, link: e.target.value })} className="mt-1.5 font-normal" />
            </label>
            {msg.erro && <p role="alert" className="text-sm text-rose-600">{msg.erro}</p>}
            {msg.ok && !mudou && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{msg.ok}</p>}
            {bio && bio.status !== "rascunho" && mudou && (
              <p className="text-xs text-amber-700 dark:text-amber-300">Ao salvar, vira a versão {bio.versao + 1} e precisa ser enviada de novo.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" size="sm" disabled={ocupado || !mudou} onClick={() => salvar(false)}>Salvar rascunho</Button>
              <Button type="button" size="sm" disabled={ocupado || !v.texto.trim() || (bio?.status === "aguardando" && !mudou)} onClick={() => salvar(true)}>
                <Send size={14} /> {bio?.status === "aguardando" && !mudou ? "Aguardando o cliente" : "Enviar para aprovação"}
              </Button>
            </div>
            <p className="text-xs text-zinc-500">O cliente aprova no mesmo link de aprovação dos conteúdos (menu Aprovações).</p>
          </>
        ) : (
          !bio && <p className="text-sm text-zinc-500">Nenhuma bio proposta ainda.</p>
        )}
      </div>
      <BioPreview bio={v} usuario={usuario} empresa={empresa} cor={cor} className="lg:w-80" />
    </div>
  );
}
