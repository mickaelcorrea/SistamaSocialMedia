"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Copy, Eye, EyeOff, KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Input, Select } from "@/components/ui";
import { excluirAcessoAction, revelarSenhaAction, salvarAcessoAction } from "@/app/(app)/clientes/[id]/acessos-actions";

export type AcessoVista = { id: string; rede: string; usuario: string; observacao: string; temSenha: boolean };

const REDES: Record<string, string> = {
  instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", linkedin: "LinkedIn", youtube: "YouTube", outro: "Outro",
};

/** Usuário e senha das redes do cliente. A senha só vem do servidor quando alguém clica em Mostrar ou Copiar. */
export function Acessos({ clienteId, acessos, podeEditar, cofreOk }: { clienteId: string; acessos: AcessoVista[]; podeEditar: boolean; cofreOk: boolean }) {
  const [editando, setEditando] = useState<string | null>(null); // id, "novo" ou null
  const [erro, setErro] = useState<string>();
  return (
    <div className="p-5">
      {erro && <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{erro}</p>}
      {!cofreOk && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Para guardar senhas, defina a variável CREDENCIAIS_KEY ou BETTER_AUTH_SECRET no servidor.
        </p>
      )}
      <ul className="space-y-3">
        {acessos.length === 0 && editando !== "novo" && <li className="text-sm text-zinc-500">Nenhum acesso guardado ainda.</li>}
        {acessos.map((a) =>
          editando === a.id ? (
            <li key={a.id}><FormAcesso clienteId={clienteId} acesso={a} fechar={() => setEditando(null)} /></li>
          ) : (
            <Linha key={a.id} a={a} podeEditar={podeEditar} editar={() => setEditando(a.id)} erro={setErro} />
          ),
        )}
        {editando === "novo" && <li><FormAcesso clienteId={clienteId} fechar={() => setEditando(null)} /></li>}
      </ul>
      {podeEditar && cofreOk && editando === null && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => setEditando("novo")}>
          <Plus size={14} /> Adicionar acesso
        </Button>
      )}
    </div>
  );
}

function Linha({ a, podeEditar, editar, erro }: { a: AcessoVista; podeEditar: boolean; editar: () => void; erro: (e?: string) => void }) {
  const [senha, setSenha] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [ocupado, iniciar] = useTransition();

  const buscar = async () => {
    if (senha !== null) return senha;
    const r = await revelarSenhaAction(a.id);
    erro(r.erro);
    return r.senha ?? null;
  };
  const mostrar = () =>
    iniciar(async () => {
      if (senha !== null) return setSenha(null);
      setSenha(await buscar());
    });
  const copiar = () =>
    iniciar(async () => {
      const s = await buscar();
      if (s === null) return;
      await navigator.clipboard.writeText(s);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    });
  const excluir = () => {
    if (!confirm(`Excluir o acesso ${REDES[a.rede] ?? a.rede} (${a.usuario})?`)) return;
    iniciar(async () => erro((await excluirAcessoAction(a.id)).erro));
  };

  return (
    <li className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-vinho dark:text-areia">
          <KeyRound size={13} /> {REDES[a.rede] ?? a.rede}
        </span>
        {podeEditar && (
          <div className="flex gap-1">
            <button type="button" onClick={editar} aria-label="Editar acesso" className="rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"><Pencil size={14} /></button>
            <button type="button" onClick={excluir} aria-label="Excluir acesso" className="rounded p-1 text-zinc-400 hover:text-rose-600"><Trash2 size={14} /></button>
          </div>
        )}
      </div>
      <dl className="mt-2 grid grid-cols-[4.5rem_1fr] items-center gap-x-2 gap-y-1.5 text-sm">
        <dt className="text-zinc-500">Usuário</dt>
        <dd className="truncate font-medium">{a.usuario}</dd>
        <dt className="text-zinc-500">Senha</dt>
        <dd className="flex min-w-0 items-center gap-1">
          {a.temSenha ? (
            <>
              <span className="truncate font-mono">{senha ?? "••••••••"}</span>
              <button type="button" onClick={mostrar} disabled={ocupado} aria-label={senha === null ? "Mostrar senha" : "Esconder senha"} className="ml-auto rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">
                {senha === null ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
              <button type="button" onClick={copiar} disabled={ocupado} aria-label="Copiar senha" className="rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">
                <Copy size={15} />
              </button>
              {copiado && <span className="text-xs text-emerald-600">copiada</span>}
            </>
          ) : (
            <span className="text-zinc-400">sem senha</span>
          )}
        </dd>
      </dl>
      {a.observacao && <p className="mt-2 text-xs text-zinc-500">{a.observacao}</p>}
    </li>
  );
}

function FormAcesso({ clienteId, acesso, fechar }: { clienteId: string; acesso?: AcessoVista; fechar: () => void }) {
  const [erro, setErro] = useState<string>();
  const [ocupado, iniciar] = useTransition();
  const [ver, setVer] = useState(false);
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const dados = { rede: String(f.get("rede")) as "instagram", usuario: String(f.get("usuario")), senha: String(f.get("senha")), observacao: String(f.get("observacao")) };
    iniciar(async () => {
      const r = await salvarAcessoAction(clienteId, acesso?.id ?? null, dados);
      if (r.erro) setErro(r.erro);
      else fechar();
    });
  };
  return (
    <form onSubmit={enviar} className="space-y-2 rounded-lg border border-vinho/30 bg-creme/40 p-3 dark:border-areia/20 dark:bg-zinc-900">
      {erro && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{erro}</p>}
      <Select name="rede" aria-label="Rede" defaultValue={acesso?.rede ?? "instagram"}>
        {Object.entries(REDES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </Select>
      <Input name="usuario" aria-label="Usuário" placeholder="Usuário ou e-mail" defaultValue={acesso?.usuario} autoComplete="off" required />
      <div className="relative">
        <Input
          name="senha"
          aria-label="Senha"
          type={ver ? "text" : "password"}
          placeholder={acesso?.temSenha ? "Nova senha (vazio mantém a atual)" : "Senha"}
          autoComplete="new-password"
          required={!acesso}
          className="pr-9"
        />
        <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? "Esconder senha" : "Mostrar senha"} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400">
          {ver ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
      <Input name="observacao" aria-label="Observação" placeholder="Observação (ex.: 2FA no celular do cliente)" defaultValue={acesso?.observacao} />
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" size="sm" onClick={fechar}>Cancelar</Button>
        <Button type="submit" size="sm" disabled={ocupado}>{ocupado ? "Salvando…" : "Salvar"}</Button>
      </div>
    </form>
  );
}
