"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Pencil, Plus, Trash2, UserPlus } from "lucide-react";
import {
  criarServicoAction, enviarPropostaAction, excluirPropostaAction, excluirServicoAction, mudarStatusPropostaAction, virarClienteAction,
} from "@/app/(app)/propostas/actions";
import { Button, Card, CardHeader, Input, Select } from "@/components/ui";
import { JanelaProposta } from "./janela";
import { BotaoPdf } from "./responder";
import type { ServicoVista } from "./editor";
import { lerValor } from "@/lib/financeiro";
import { usePronto } from "@/lib/formulario";
import type { EnvioProposta, StatusProposta } from "@/lib/proposta";
import { brlCentavos } from "@/lib/utils";

export function AcoesProposta({ id, status, temCliente, podeEditar, podeExcluir, podeCadastrar }: {
  id: string; status: StatusProposta; temCliente: boolean; podeEditar: boolean; podeExcluir: boolean; podeCadastrar: boolean;
}) {
  const router = useRouter();
  const pronto = usePronto();
  const [erro, setErro] = useState<string>();
  const [envio, setEnvio] = useState<EnvioProposta>();
  const [confirmar, setConfirmar] = useState(false);
  const [pendente, iniciar] = useTransition();
  const travado = pendente || !pronto;
  const mudar = (para: "rascunho" | "aprovada" | "recusada") => iniciar(async () => setErro((await mudarStatusPropostaAction(id, para)).erro));

  function abrirWhats() {
    iniciar(async () => {
      const r = await enviarPropostaAction(id);
      setErro(r.erro);
      setEnvio(r.envio);
    });
  }
  function cadastrar() {
    iniciar(async () => {
      const r = await virarClienteAction(id);
      setErro(r.erro);
      if (r.clienteId) router.push(`/clientes/${r.clienteId}`);
    });
  }
  function excluir() {
    iniciar(async () => {
      const r = await excluirPropostaAction(id);
      setErro(r.erro);
      if (!r.erro) router.push("/propostas");
    });
  }

  return (
    <div className="mb-4 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        {status === "enviada" && podeEditar && (
          <>
            <Button type="button" variant="success" disabled={travado} onClick={abrirWhats}><MessageCircle size={16} /> WhatsApp</Button>
            <Button type="button" variant="secondary" disabled={travado} onClick={() => mudar("aprovada")}>Marcar aprovada</Button>
            <Button type="button" variant="secondary" disabled={travado} onClick={() => mudar("recusada")}>Marcar recusada</Button>
          </>
        )}
        {status === "aprovada" && !temCliente && podeEditar && podeCadastrar && <Button type="button" disabled={travado} onClick={cadastrar}><UserPlus size={16} /> Cadastrar como cliente</Button>}
        {(status === "enviada" || status === "recusada") && podeEditar && <Button type="button" variant="secondary" disabled={travado} onClick={() => mudar("rascunho")}><Pencil size={16} /> Voltar para rascunho</Button>}
        {status !== "rascunho" && <BotaoPdf />}
        {podeExcluir && (confirmar ? (
          <Button type="button" variant="danger" disabled={travado} onClick={excluir}>Excluir de vez?</Button>
        ) : (
          <Button type="button" variant="ghost" onClick={() => setConfirmar(true)}><Trash2 size={16} /> Excluir</Button>
        ))}
      </div>
      {erro && <p role="alert" className="mt-2 text-sm text-rose-600">{erro}</p>}
      {envio && <JanelaProposta envio={envio} aoFechar={() => setEnvio(undefined)} />}
    </div>
  );
}

export function Catalogo({ servicos, podeEditar }: { servicos: ServicoVista[]; podeEditar: boolean }) {
  const pronto = usePronto();
  const [erro, setErro] = useState<string>();
  const [pendente, iniciar] = useTransition();

  function adicionar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    iniciar(async () => {
      const r = await criarServicoAction({ nome: String(f.get("nome")), precoCentavos: Math.round(lerValor(String(f.get("preco"))) * 100), mensal: f.get("mensal") === "m" });
      setErro(r.erro);
      if (!r.erro) form.reset();
    });
  }

  return (
    <Card className="self-start">
      <CardHeader title="Seus serviços" sub="Aparecem como atalho ao montar a proposta" />
      <div className="p-5">
        {servicos.length === 0 && <p className="text-sm text-zinc-500">Nenhum serviço cadastrado ainda.</p>}
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {servicos.map((s) => (
            <li key={s.id} className="flex items-center gap-2 py-2 text-sm">
              <span className="min-w-0 flex-1 break-words">{s.nome}</span>
              <span className="whitespace-nowrap text-xs tabular-nums text-zinc-500">{brlCentavos(s.precoCentavos)}{s.mensal && "/mês"}</span>
              {podeEditar && <button type="button" disabled={pendente} aria-label={`Remover ${s.nome}`} onClick={() => iniciar(async () => setErro((await excluirServicoAction(s.id)).erro))} className="p-1 text-zinc-400 hover:text-rose-600"><Trash2 size={14} /></button>}
            </li>
          ))}
        </ul>
        {podeEditar && (
          <form onSubmit={adicionar} className="mt-4 grid grid-cols-2 gap-2">
            <Input name="nome" required minLength={2} maxLength={160} placeholder="Ex.: Sessão de fotos" aria-label="Nome do serviço" className="col-span-2" />
            <Input name="preco" inputMode="decimal" placeholder="R$ 0,00" aria-label="Preço" />
            <Select name="mensal" aria-label="Cobrança"><option value="m">Por mês</option><option value="u">Uma vez</option></Select>
            <Button type="submit" variant="secondary" disabled={pendente || !pronto} className="col-span-2"><Plus size={14} /> Adicionar serviço</Button>
          </form>
        )}
        {erro && <p role="alert" className="mt-2 text-sm text-rose-600">{erro}</p>}
      </div>
    </Card>
  );
}
