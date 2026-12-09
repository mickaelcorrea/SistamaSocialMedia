"use client";

import { useState } from "react";
import { Upload, Search, FileImage, FileVideo, FileText, Type, File, Download } from "lucide-react";
import { Button, Card, ClienteLogo, Input, PageHeader, Progress, Select } from "@/components/ui";
import { arquivos, clientes, getCliente, organizacao } from "@/lib/mock";
import { dataCurta } from "@/lib/utils";

const ICONE = { imagem: FileImage, video: FileVideo, pdf: FileText, fonte: Type, doc: File };
const PASTAS = ["Identidade visual", "Artes", "Fotos", "Vídeos", "Contratos", "Referências"];

const tamanho = (mb: number) => (mb >= 1 ? `${mb.toLocaleString("pt-BR")} MB` : `${Math.round(mb * 1024)} KB`);

export default function BibliotecaPage() {
  const [cli, setCli] = useState("todos");
  const [pasta, setPasta] = useState("todas");
  const [busca, setBusca] = useState("");

  const vis = arquivos.filter(
    (a) =>
      (cli === "todos" || a.clienteId === cli) &&
      (pasta === "todas" || a.pasta === pasta) &&
      a.nome.toLowerCase().includes(busca.toLowerCase()),
  );

  return (
    <>
      <PageHeader title="Biblioteca de arquivos" sub="Separada por cliente, com links protegidos para download" actions={<Button><Upload size={16} /> Enviar arquivos</Button>} />

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <div className="space-y-4">
          <Card className="p-2">
            {["todas", ...PASTAS].map((p) => (
              <button
                key={p}
                onClick={() => setPasta(p)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${pasta === p ? "bg-brand-50 font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-200" : "hover:bg-zinc-50 dark:hover:bg-zinc-800"}`}
              >
                {p === "todas" ? "Todas as pastas" : p}
              </button>
            ))}
          </Card>
          <Card className="p-4">
            <p className="mb-2 text-sm">Armazenamento</p>
            <Progress valor={organizacao.uso.armazenamentoGb} max={organizacao.limites.armazenamentoGb} />
            <p className="mt-2 text-xs text-zinc-500">
              {organizacao.uso.armazenamentoGb.toLocaleString("pt-BR")} GB de {organizacao.limites.armazenamentoGb} GB
            </p>
          </Card>
        </div>

        <div>
          <div className="mb-4 flex flex-wrap gap-3">
            <div className="relative w-full max-w-xs">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar arquivo" className="pl-9" />
            </div>
            <Select value={cli} onChange={(e) => setCli(e.target.value)}>
              <option value="todos">Todos os clientes</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.empresa}</option>)}
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {vis.map((a) => {
              const Icon = ICONE[a.tipo];
              const c = getCliente(a.clienteId)!;
              return (
                <Card key={a.id} className="group overflow-hidden">
                  <div className="grid h-28 place-items-center bg-zinc-50 dark:bg-zinc-800/50">
                    <Icon size={36} className="text-zinc-300 dark:text-zinc-600" />
                  </div>
                  <div className="flex items-center gap-3 p-3">
                    <ClienteLogo nome={c.empresa} cor={c.cor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{a.nome}</p>
                      <p className="text-xs text-zinc-500">
                        {a.pasta} · {tamanho(a.tamanhoMb)} · {dataCurta(a.data)}
                      </p>
                    </div>
                    <button className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Baixar">
                      <Download size={16} />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
          {vis.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">Nenhum arquivo encontrado.</p>}
        </div>
      </div>
    </>
  );
}
