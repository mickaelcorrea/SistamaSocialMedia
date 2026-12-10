"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Plus, Plug, AlertTriangle } from "lucide-react";
import { Avatar, Badge, Button, Card, CardHeader, Input, Label, PageHeader, Progress, Select } from "@/components/ui";
import { clientes, organizacao, planosSaaS, usuarios } from "@/lib/mock";
import { brl, cn } from "@/lib/utils";

const ABAS = ["Organização", "Equipe e permissões", "Redes sociais", "Notificações", "Plano e cobrança"] as const;
type Aba = (typeof ABAS)[number];

const MODULOS = ["Clientes", "Calendário", "Conteúdos", "Aprovações", "IA", "Relatórios", "Financeiro", "Propostas"];
const PAPEIS: Record<string, string[]> = {
  admin: MODULOS,
  editor: ["Clientes", "Calendário", "Conteúdos", "Aprovações", "IA", "Relatórios"],
  designer: ["Calendário", "Conteúdos"],
  atendimento: ["Clientes", "Calendário", "Aprovações", "Relatórios", "Propostas"],
};

export default function ConfiguracoesPage() {
  const [aba, setAba] = useState<Aba>("Organização");

  return (
    <>
      <PageHeader title="Configurações" />
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800">
        {ABAS.map((a) => (
          <button
            key={a}
            onClick={() => setAba(a)}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm",
              aba === a ? "border-brand-600 font-medium text-brand-700 dark:text-brand-300" : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200",
            )}
          >
            {a}
          </button>
        ))}
      </div>

      {aba === "Organização" && (
        <Card className="max-w-2xl">
          <CardHeader title="Dados da organização" sub="Aparecem no portal do cliente e nos relatórios em PDF" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label>Nome da agência</Label><Input defaultValue={organizacao.nome} /></div>
            <div><Label>CNPJ</Label><Input placeholder="00.000.000/0001-00" /></div>
            <div><Label>E-mail de contato</Label><Input defaultValue="contato@studiolumen.com.br" /></div>
            <div><Label>Cor principal</Label><div className="flex gap-2">{["#6a2931", "#531b24", "#c6b7a2", "#e7d8c3", "#261a1e"].map((c, i) => <button key={c} className={cn("h-8 w-8 rounded-full ring-offset-2 dark:ring-offset-zinc-900", i === 0 && "ring-2 ring-zinc-400")} style={{ background: c }} />)}</div></div>
            <div><Label>Logotipo</Label><Button variant="secondary" size="sm">Enviar logo</Button></div>
          </div>
          <div className="flex justify-end border-t border-zinc-100 px-5 py-3 dark:border-zinc-800"><Button>Salvar</Button></div>
        </Card>
      )}

      {aba === "Equipe e permissões" && (
        <div className="space-y-6">
          <p className="rounded-lg bg-brand-50 px-4 py-3 text-sm text-vinho dark:bg-brand-900/40 dark:text-brand-200">
            Convites, papéis e remoção de pessoas já funcionam de verdade na tela{" "}
            <Link href="/equipe" className="font-semibold underline">Equipe</Link>. A tabela abaixo é o modelo de permissões.
          </p>
          <Card>
            <CardHeader title={`Colaboradores (${usuarios.length}/${organizacao.limites.colaboradores})`} action={<Button size="sm"><Plus size={14} /> Convidar</Button>} />
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {usuarios.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <Avatar iniciais={u.iniciais} cor={u.cor} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{u.nome}</p>
                    <p className="text-xs text-zinc-500">{u.email}</p>
                  </div>
                  <span className="text-xs text-zinc-500">
                    {u.clientes === "todos" ? "Todos os clientes" : `${u.clientes.length} clientes: ${u.clientes.map((id) => clientes.find((c) => c.id === id)?.empresa.split(" ")[0]).join(", ")}`}
                  </span>
                  <Select defaultValue={u.papel} disabled={u.papel === "admin"}>
                    <option value="admin">Administrador</option>
                    <option value="editor">Editor</option>
                    <option value="designer">Designer</option>
                    <option value="atendimento">Atendimento</option>
                  </Select>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Permissões por papel" sub="Cada colaborador só vê os módulos e clientes liberados" />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-100 text-left text-xs text-zinc-500 dark:border-zinc-800">
                    <th className="px-5 py-2 font-medium">Módulo</th>
                    {Object.keys(PAPEIS).map((p) => <th key={p} className="px-5 py-2 text-center font-medium capitalize">{p}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {MODULOS.map((m) => (
                    <tr key={m}>
                      <td className="px-5 py-2.5">{m}</td>
                      {Object.entries(PAPEIS).map(([p, mods]) => (
                        <td key={p} className="px-5 py-2.5 text-center">
                          <input type="checkbox" defaultChecked={mods.includes(m)} disabled={p === "admin"} className="h-4 w-4 accent-brand-600" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {aba === "Redes sociais" && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            Publicação automática e métricas dependem da aprovação de cada plataforma (App Review da Meta, auditoria do TikTok etc.). Até lá, o fluxo é agendar e publicar manualmente.
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[
              { nome: "Instagram", contas: 5, status: "conectado" },
              { nome: "Facebook", contas: 4, status: "conectado" },
              { nome: "TikTok", contas: 1, status: "token expira em 3 dias" },
              { nome: "LinkedIn", contas: 0, status: "desconectado" },
              { nome: "Pinterest", contas: 0, status: "desconectado" },
            ].map((r) => (
              <Card key={r.nome} className="p-5">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{r.nome}</p>
                  <Badge cor={r.status === "conectado" ? "emerald" : r.contas ? "amber" : "zinc"}>{r.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-zinc-500">{r.contas} conta(s) de clientes</p>
                <Button variant="secondary" size="sm" className="mt-4"><Plug size={14} /> {r.contas ? "Gerenciar" : "Conectar"}</Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {aba === "Notificações" && (
        <Card className="max-w-2xl">
          <CardHeader title="Preferências de notificação" />
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 text-left text-xs text-zinc-500 dark:border-zinc-800">
                <th className="px-5 py-2 font-medium">Evento</th>
                <th className="px-5 py-2 text-center font-medium">No app</th>
                <th className="px-5 py-2 text-center font-medium">E-mail</th>
                <th className="px-5 py-2 text-center font-medium">WhatsApp <span className="text-[10px]">(em breve)</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {["Cliente aprovou conteúdo", "Cliente pediu alteração", "Novo comentário", "Tarefa atrasada", "Publicação próxima", "Pagamento vencendo", "Contrato perto do fim"].map((e) => (
                <tr key={e}>
                  <td className="px-5 py-2.5">{e}</td>
                  <td className="px-5 py-2.5 text-center"><input type="checkbox" defaultChecked className="h-4 w-4 accent-brand-600" /></td>
                  <td className="px-5 py-2.5 text-center"><input type="checkbox" defaultChecked={e.startsWith("Cliente")} className="h-4 w-4 accent-brand-600" /></td>
                  <td className="px-5 py-2.5 text-center"><input type="checkbox" disabled className="h-4 w-4" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {aba === "Plano e cobrança" && (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1">
                <p className="text-sm text-zinc-500">Plano atual</p>
                <p className="text-xl font-semibold">{organizacao.plano} · {brl(149)}/mês</p>
                <p className="text-xs text-zinc-500">Próxima cobrança em 1º de janeiro · cartão final 4417</p>
              </div>
              <Button variant="secondary">Histórico de cobranças</Button>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {([
                ["Clientes", organizacao.uso.clientes, organizacao.limites.clientes, ""],
                ["Colaboradores", organizacao.uso.colaboradores, organizacao.limites.colaboradores, ""],
                ["Armazenamento", organizacao.uso.armazenamentoGb, organizacao.limites.armazenamentoGb, " GB"],
                ["Créditos de IA", organizacao.uso.creditosIA, organizacao.limites.creditosIA, ""],
              ] as const).map(([l, u, m, s]) => (
                <div key={l}>
                  <div className="mb-1.5 flex justify-between text-sm"><span>{l}</span><span className="tabular-nums text-zinc-500">{u}{s} / {m}{s}</span></div>
                  <Progress valor={u} max={m} />
                </div>
              ))}
            </div>
          </Card>
          <div className="grid gap-4 md:grid-cols-3">
            {planosSaaS.map((p) => (
              <Card key={p.id} className={cn("p-5", p.nome === organizacao.plano && "border-brand-400 ring-2 ring-brand-100 dark:border-brand-600 dark:ring-brand-900")}>
                <p className="font-semibold">{p.nome}</p>
                <p className="mt-2 text-2xl font-semibold">{brl(p.mensal)}<span className="text-sm font-normal text-zinc-500">/mês</span></p>
                <ul className="mt-4 space-y-1.5 text-sm">
                  {[`${p.clientes} clientes`, `${p.colaboradores} colaboradores`, `${p.armazenamentoGb} GB`, `${p.creditosIA.toLocaleString("pt-BR")} créditos de IA`].map((f) => (
                    <li key={f} className="flex items-center gap-2"><Check size={14} className="text-emerald-500" /> {f}</li>
                  ))}
                </ul>
                <Button className="mt-5 w-full" variant={p.nome === organizacao.plano ? "secondary" : "primary"} disabled={p.nome === organizacao.plano}>
                  {p.nome === organizacao.plano ? "Plano atual" : p.mensal > 149 ? "Fazer upgrade" : "Fazer downgrade"}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
