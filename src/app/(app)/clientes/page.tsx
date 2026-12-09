"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { Badge, Button, Card, ClienteLogo, Input, Label, PageHeader, Select, Textarea } from "@/components/ui";
import { clientes as base, conteudos, organizacao, type Cliente } from "@/lib/mock";
import { brl, CANAL_LABEL } from "@/lib/utils";

const COR_STATUS = { ativo: "emerald", pausado: "amber", inativo: "zinc" } as const;

export default function ClientesPage() {
  const [lista, setLista] = useState<Cliente[]>(base);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("todos");
  const [modal, setModal] = useState(false);

  const filtrados = lista.filter(
    (c) =>
      (status === "todos" || c.status === status) &&
      (c.empresa + c.responsavel + c.segmento).toLowerCase().includes(busca.toLowerCase()),
  );

  function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const novo: Cliente = {
      ...base[0],
      id: `c${lista.length + 1}`,
      empresa: String(f.get("empresa")),
      responsavel: String(f.get("responsavel")),
      segmento: String(f.get("segmento")),
      email: String(f.get("email")),
      whatsapp: String(f.get("whatsapp")),
      instagram: String(f.get("instagram")),
      valor: Number(f.get("valor")) || 0,
      status: "ativo",
      cor: "bg-violet-600",
    };
    setLista([novo, ...lista]);
    setModal(false);
  }

  const noLimite = lista.length >= organizacao.limites.clientes;

  return (
    <>
      <PageHeader
        title="Clientes"
        sub={`${lista.length} de ${organizacao.limites.clientes} clientes do plano ${organizacao.plano}`}
        actions={
          <Button onClick={() => setModal(true)} disabled={noLimite}>
            <Plus size={16} /> Novo cliente
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-full max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou segmento" className="pl-9" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="todos">Todos os status</option>
          <option value="ativo">Ativos</option>
          <option value="pausado">Pausados</option>
          <option value="inativo">Inativos</option>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtrados.map((c) => {
          const qtd = conteudos.filter((p) => p.clienteId === c.id && p.data.startsWith("2026-12")).length;
          const pend = conteudos.filter((p) => p.clienteId === c.id && p.status === "aguardando").length;
          return (
            <Link key={c.id} href={`/clientes/${c.id}`}>
              <Card className="h-full p-5 transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-700">
                <div className="flex items-start gap-3">
                  <ClienteLogo nome={c.empresa} cor={c.cor} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{c.empresa}</p>
                    <p className="text-xs text-zinc-500">
                      {c.segmento} · {c.responsavel}
                    </p>
                  </div>
                  <Badge cor={COR_STATUS[c.status]}>{c.status}</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {c.canais.map((k) => (
                    <span key={k} className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {CANAL_LABEL[k]}
                    </span>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-3 border-t border-zinc-100 pt-4 text-center dark:border-zinc-800">
                  <div>
                    <p className="text-sm font-semibold">{qtd}</p>
                    <p className="text-[11px] text-zinc-500">no mês</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{pend}</p>
                    <p className="text-[11px] text-zinc-500">p/ aprovar</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{brl(c.valor)}</p>
                    <p className="text-[11px] text-zinc-500">vence dia {c.vencimento}</p>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setModal(false)}>
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={salvar}>
              <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
                <h2 className="font-semibold">Novo cliente</h2>
                <button type="button" onClick={() => setModal(false)} aria-label="Fechar">
                  <X size={18} />
                </button>
              </div>
              <div className="grid gap-4 p-6 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label>Empresa *</Label>
                  <Input name="empresa" required placeholder="Ex.: Padaria Trigo Bom" />
                </div>
                <div>
                  <Label>Responsável</Label>
                  <Input name="responsavel" placeholder="Nome do contato" />
                </div>
                <div>
                  <Label>Segmento</Label>
                  <Input name="segmento" placeholder="Ex.: Alimentação" />
                </div>
                <div>
                  <Label>E-mail</Label>
                  <Input name="email" type="email" />
                </div>
                <div>
                  <Label>WhatsApp</Label>
                  <Input name="whatsapp" placeholder="(48) 99999-9999" />
                </div>
                <div>
                  <Label>Instagram</Label>
                  <Input name="instagram" placeholder="@perfil" />
                </div>
                <div>
                  <Label>Valor mensal (R$)</Label>
                  <Input name="valor" type="number" min={0} />
                </div>
                <div className="sm:col-span-2">
                  <Label>Público-alvo (briefing)</Label>
                  <Textarea rows={2} placeholder="Quem a marca quer alcançar?" />
                </div>
                <div className="sm:col-span-2">
                  <Label>Tom de voz</Label>
                  <Input placeholder="Ex.: acolhedor e bem-humorado" />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-zinc-100 px-6 py-4 dark:border-zinc-800">
                <Button type="button" variant="secondary" onClick={() => setModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Salvar cliente</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
