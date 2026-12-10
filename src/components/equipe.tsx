"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Copy, Trash2, UserPlus, X } from "lucide-react";
import { Avatar, Badge, Button, Card, CardHeader, Input, Label, Select } from "./ui";
import { iniciais } from "./shell";
import { authClient, mensagemDeErro } from "@/lib/auth-client";
import { PAPEL_LABEL, type Papel } from "@/lib/permissions";
import { dataCurta } from "@/lib/utils";

type Membro = { id: string; userId: string; papel: string; nome: string; email: string; desde: string };
type Convite = { id: string; email: string; papel: string; expira: string };

const PAPEIS_CONVITE: Papel[] = ["admin", "editor", "designer", "atendimento"];

export function GerenciarEquipe({
  eu, podeGerenciar, membros, convites,
}: { eu: string; podeGerenciar: boolean; membros: Membro[]; convites: Convite[] }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [novoLink, setNovoLink] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const linkDe = (id: string) => `${window.location.origin}/convite/${id}`;

  async function convidar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const form = e.currentTarget;
    const f = new FormData(form);
    const r = await authClient.organization.inviteMember({
      email: String(f.get("email")).trim().toLowerCase(),
      role: String(f.get("papel")) as Papel,
    });
    setEnviando(false);
    if (r.error) return setErro(mensagemDeErro(r.error));
    form.reset();
    setNovoLink(linkDe(r.data!.id));
    router.refresh();
  }

  async function copiar(id: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(id);
      setTimeout(() => setCopiado(null), 2000);
    } catch {
      setErro("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  async function executar(acao: () => Promise<{ error: unknown }>) {
    setErro(null);
    const r = await acao();
    if (r.error) return setErro(mensagemDeErro(r.error as never));
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <CardHeader title="Pessoas" sub="Cada papel libera módulos diferentes" />
        {erro && <p role="alert" className="mx-5 mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{erro}</p>}
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {membros.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <Avatar iniciais={iniciais(m.nome)} cor="bg-vinho" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {m.nome} {m.userId === eu && <span className="text-xs font-normal text-zinc-500">(você)</span>}
                </p>
                <p className="truncate text-xs text-zinc-500">{m.email} · desde {dataCurta(m.desde.slice(0, 10))}</p>
              </div>
              {podeGerenciar && m.papel !== "owner" && m.userId !== eu ? (
                <>
                  <Select
                    aria-label={`Papel de ${m.nome}`}
                    defaultValue={m.papel}
                    onChange={(e) =>
                      executar(() => authClient.organization.updateMemberRole({ memberId: m.id, role: e.target.value as Papel }))
                    }
                  >
                    {PAPEIS_CONVITE.map((p) => <option key={p} value={p}>{PAPEL_LABEL[p]}</option>)}
                  </Select>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remover ${m.nome}`}
                    onClick={() => {
                      if (window.confirm(`Remover ${m.nome} da equipe?`))
                        executar(() => authClient.organization.removeMember({ memberIdOrEmail: m.id }));
                    }}
                  >
                    <Trash2 size={14} />
                  </Button>
                </>
              ) : (
                <Badge cor={m.papel === "owner" ? "brand" : "zinc"}>{PAPEL_LABEL[m.papel as Papel] ?? m.papel}</Badge>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <div className="space-y-6">
        {podeGerenciar && (
          <Card>
            <CardHeader title="Convidar pessoa" sub="Ela recebe um link para entrar na equipe" />
            <form onSubmit={convidar} className="space-y-3 p-5">
              <div>
                <Label>E-mail</Label>
                <Input name="email" type="email" required placeholder="nome@agencia.com.br" />
              </div>
              <div>
                <Label>Papel</Label>
                <Select name="papel" defaultValue="editor" className="w-full">
                  {PAPEIS_CONVITE.map((p) => <option key={p} value={p}>{PAPEL_LABEL[p]}</option>)}
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={enviando}>
                <UserPlus size={16} /> {enviando ? "Convidando…" : "Gerar convite"}
              </Button>
              {novoLink && (
                <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                  <p className="mb-1 font-medium">Convite criado. Envie este link para a pessoa:</p>
                  <p className="break-all font-mono">{novoLink}</p>
                  <Button type="button" size="sm" variant="secondary" className="mt-2" onClick={() => copiar("novo", novoLink)}>
                    <Copy size={12} /> {copiado === "novo" ? "Copiado!" : "Copiar link"}
                  </Button>
                </div>
              )}
            </form>
          </Card>
        )}

        <Card>
          <CardHeader title="Convites pendentes" />
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {convites.length === 0 && <li className="px-5 py-4 text-sm text-zinc-500">Nenhum convite pendente.</li>}
            {convites.map((c) => (
              <li key={c.id} className="flex items-center gap-2 px-5 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate">{c.email}</p>
                  <p className="text-xs text-zinc-500">
                    {PAPEL_LABEL[c.papel as Papel] ?? c.papel} · vence {dataCurta(c.expira.slice(0, 10))}
                  </p>
                </div>
                <Button size="sm" variant="ghost" aria-label="Copiar link do convite" onClick={() => copiar(c.id, linkDe(c.id))}>
                  <Copy size={14} /> {copiado === c.id ? "Copiado!" : ""}
                </Button>
                {podeGerenciar && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Cancelar convite"
                    onClick={() => executar(() => authClient.organization.cancelInvitation({ invitationId: c.id }))}
                  >
                    <X size={14} />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
