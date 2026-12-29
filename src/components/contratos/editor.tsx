"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, RotateCcw } from "lucide-react";
import { salvarContratoAction } from "@/app/(app)/contratos/actions";
import { JanelaMensagem } from "@/components/conteudos/whatsapp";
import { Button, Card, CardHeader, Input, Select, Textarea } from "@/components/ui";
import { AVISO_DIAS, fimDoPrazo, mensagemDeContrato, modeloDeContrato, prazoDe, PRAZOS_MESES, PREENCHER, type EnvioContrato, type Prazo } from "@/lib/contrato";
import { lerValor } from "@/lib/financeiro";
import { usePronto } from "@/lib/formulario";
import { dataLonga } from "@/lib/utils";

export type ClienteContrato = { id: string; empresa: string; responsavel: string; valorCentavos: number; dia: number | null; servicos: string[] };
export type ValoresContrato = { clienteId: string; titulo: string; inicio: string; fim: string; valorCentavos: number; texto: string };

export function JanelaContrato({ envio, aoFechar }: { envio: EnvioContrato; aoFechar: () => void }) {
  return (
    <JanelaMensagem
      titulo={`Enviar contrato para ${envio.empresa}`}
      telefone={envio.telefone}
      mensagem={() => mensagemDeContrato(envio, `${window.location.origin}/contrato/${envio.token}`)}
      aoFechar={aoFechar}
    />
  );
}

const emReais = (c: number) => (c ? (c / 100).toFixed(2).replace(".", ",") : "");

export function EditorContrato({ id, valores, clientes, agencia, documentoAgencia }: { id: string | null; valores: ValoresContrato; clientes: ClienteContrato[]; agencia: string; documentoAgencia: string }) {
  const router = useRouter();
  const pronto = usePronto();
  const [v, setV] = useState({ ...valores, valor: emReais(valores.valorCentavos) });
  // null = o texto acompanha o modelo; depois que a pessoa escreve, o texto é dela
  const [proprio, setProprio] = useState<string | null>(valores.texto || null);
  const [prazo, setPrazo] = useState<Prazo>(prazoDe(valores.inicio, valores.fim));
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState(false);
  const [feito, setFeito] = useState<{ id: string; envio: EnvioContrato }>();
  const [salvando, iniciar] = useTransition();

  const cliente = clientes.find((c) => c.id === v.clienteId);
  const valorCentavos = Math.round(lerValor(v.valor) * 100);
  const texto = proprio ?? modeloDeContrato({
    agencia, documentoAgencia, empresa: cliente?.empresa ?? "", responsavel: cliente?.responsavel ?? "", servicos: cliente?.servicos ?? [],
    valorCentavos, dia: cliente?.dia ?? null, inicio: v.inicio, fim: v.fim,
  });
  const falta = texto.split(PREENCHER).length - 1;

  // Com uma duração pronta, o término acompanha o início
  function mudarInicio(inicio: string) {
    setV({ ...v, inicio, fim: prazo === "indeterminado" || prazo === "data" ? v.fim : fimDoPrazo(inicio, Number(prazo)) });
  }
  function mudarPrazo(p: Prazo) {
    setPrazo(p);
    if (p === "indeterminado") setV({ ...v, fim: "" });
    else if (p !== "data") setV({ ...v, fim: fimDoPrazo(v.inicio, Number(p)) });
    else if (!v.fim) setV({ ...v, fim: fimDoPrazo(v.inicio, 12) });
  }

  function escolherCliente(clienteId: string) {
    const c = clientes.find((x) => x.id === clienteId);
    setV({ ...v, clienteId, valor: emReais(c?.valorCentavos ?? 0) });
  }

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const enviar = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "enviar";
    setAviso(false);
    iniciar(async () => {
      const r = await salvarContratoAction(id, { clienteId: v.clienteId, titulo: v.titulo, texto, valorCentavos, inicio: v.inicio, fim: v.fim }, enviar);
      setErro(r.erro);
      if (r.id && r.envio) setFeito({ id: r.id, envio: r.envio });
      // Se salvou mas o envio falhou, vai para o contrato criado, para não duplicar ao tentar de novo
      else if (r.id && !id) router.push(`/contratos/${r.id}`);
      else if (!r.erro) setAviso(true);
    });
  }

  const campo = "block text-xs font-medium text-zinc-600 dark:text-zinc-400 [&>*]:mt-1.5 [&>*]:font-normal";
  return (
    <form onSubmit={salvar} className="space-y-6">
      <Card>
        <CardHeader title="Dados do contrato" />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className={campo}>Cliente
            <Select required value={v.clienteId} onChange={(e) => escolherCliente(e.target.value)} className="w-full">
              <option value="">Escolha o cliente…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.empresa}</option>)}
            </Select>
          </label>
          <label className={campo}>Título<Input required minLength={2} maxLength={160} value={v.titulo} onChange={(e) => setV({ ...v, titulo: e.target.value })} /></label>
          <label className={campo}>Início<Input type="date" required value={v.inicio} onChange={(e) => mudarInicio(e.target.value)} /></label>
          <div className={campo}>
            <label htmlFor="prazo-contrato">Prazo</label>
            <div className="flex gap-2">
              <Select id="prazo-contrato" value={prazo} onChange={(e) => mudarPrazo(e.target.value as Prazo)} className="min-w-0 flex-1">
                {PRAZOS_MESES.map((m) => <option key={m} value={m}>{m} meses</option>)}
                <option value="data">Até uma data</option>
                <option value="indeterminado">Indeterminado</option>
              </Select>
              {prazo === "data" && (
                <Input type="date" aria-label="Término" required min={v.inicio || undefined} value={v.fim} onChange={(e) => setV({ ...v, fim: e.target.value })} className="min-w-0 flex-1" />
              )}
            </div>
            <p className="text-xs text-zinc-500">
              {prazo === "indeterminado"
                ? "Sem data para acabar. Vale até uma das partes encerrar, com 30 dias de aviso."
                : v.fim ? `Termina em ${dataLonga(v.fim)}. O sistema avisa ${AVISO_DIAS} dias antes.` : "Escolha a data de início."}
            </p>
          </div>
          <label className={campo}>Valor mensal (R$)<Input inputMode="decimal" value={v.valor} onChange={(e) => setV({ ...v, valor: e.target.value })} placeholder="1800,00" /></label>
        </div>
      </Card>

      <Card>
        <CardHeader title="Texto do contrato" sub="Modelo básico para você adaptar. Peça para um advogado revisar antes do primeiro uso." />
        <div className="p-5">
          {falta > 0 && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">{falta === 1 ? "Falta completar 1 parte marcada" : `Falta completar ${falta} partes marcadas`} com [PREENCHER].</p>}
          <Textarea aria-label="Texto do contrato" rows={22} maxLength={40000} value={texto} onChange={(e) => setProprio(e.target.value)} className="leading-relaxed" />
          {proprio !== null && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span className="flex-1 basis-60">Você editou o texto. Se mudar valor ou datas acima, mude aqui também.</span>
              <Button type="button" size="sm" variant="ghost" onClick={() => { if (window.confirm("Trocar o texto atual pelo modelo? O que você escreveu será perdido.")) setProprio(null); }}><RotateCcw size={13} /> Refazer pelo modelo</Button>
            </div>
          )}
        </div>
      </Card>

      {erro && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{erro}</p>}
      {aviso && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">Rascunho salvo.</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="submit" value="salvar" variant="secondary" disabled={salvando || !pronto || !!feito}>{salvando ? "Salvando…" : "Salvar rascunho"}</Button>
        <Button type="submit" value="enviar" disabled={salvando || !pronto || !!feito || falta > 0}><MessageCircle size={16} /> Salvar e enviar</Button>
      </div>
      {feito && <JanelaContrato envio={feito.envio} aoFechar={() => { router.push(`/contratos/${feito.id}`); router.refresh(); }} />}
    </form>
  );
}
