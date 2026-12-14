"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { salvarRelatorioAction } from "@/app/(app)/relatorios/actions";
import { JanelaMensagem } from "@/components/conteudos/whatsapp";
import { Button, Card, CardHeader, Input, Select, Textarea } from "@/components/ui";
import { usePronto } from "@/lib/formulario";
import { lerNumero, mensagemDeRelatorio, nomeDoMes, NUMEROS, type EnvioRelatorio, type Numeros } from "@/lib/relatorio";

export function EscolherRelatorio({ clientes, clienteId, mes, meses }: { clientes: { id: string; nome: string }[]; clienteId: string; mes: string; meses: string[] }) {
  const router = useRouter();
  const ir = (c: string, m: string) => router.push(`/relatorios?cliente=${c}&mes=${m}`);
  return (
    <div className="mb-6 flex flex-wrap gap-3 print:hidden">
      <Select aria-label="Cliente" value={clienteId} onChange={(e) => ir(e.target.value, mes)} className="w-full sm:w-auto">
        {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
      </Select>
      <Select aria-label="Mês" value={mes} onChange={(e) => ir(clienteId, e.target.value)} className="w-full capitalize sm:w-auto">
        {meses.map((m) => <option key={m} value={m}>{nomeDoMes(m)}</option>)}
      </Select>
    </div>
  );
}

export function EditorRelatorio({ clienteId, mes, numeros, analise }: { clienteId: string; mes: string; numeros: Numeros; analise: string }) {
  const pronto = usePronto();
  const [msg, setMsg] = useState<{ erro?: string; salvo?: boolean }>({});
  const [envio, setEnvio] = useState<EnvioRelatorio>();
  const [salvando, iniciar] = useTransition();

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const enviar = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "enviar";
    const lidos = Object.fromEntries(NUMEROS.map(({ id }) => [id, lerNumero(String(f.get(id) ?? ""))])) as Numeros;
    iniciar(async () => {
      const r = await salvarRelatorioAction(clienteId, mes, { ...lidos, analise: String(f.get("analise") ?? "") }, enviar);
      setMsg({ erro: r.erro, salvo: !r.erro });
      setEnvio(r.envio);
    });
  }

  return (
    <Card className="self-start print:hidden">
      <CardHeader title="Números do mês" sub="Copie do painel da rede social. O que ficar vazio não aparece." />
      <form onSubmit={salvar} className="space-y-4 p-5">
        {NUMEROS.map(({ id, label, dica }) => (
          <label key={id} className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {label} <span className="font-normal text-zinc-400">({dica.charAt(0).toLowerCase() + dica.slice(1)})</span>
            <Input name={id} inputMode="numeric" maxLength={14} defaultValue={numeros[id]?.toLocaleString("pt-BR") ?? ""} className="mt-1.5 font-normal" />
          </label>
        ))}
        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Análise para o cliente (opcional)
          <Textarea name="analise" rows={6} maxLength={5000} defaultValue={analise} placeholder="O que foi bem, o que melhorar e os próximos passos" className="mt-1.5 font-normal" />
        </label>
        {msg.erro && <p role="alert" className="text-sm text-rose-600">{msg.erro}</p>}
        {msg.salvo && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">Relatório salvo.</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" value="salvar" variant="secondary" disabled={salvando || !pronto}>{salvando ? "Salvando…" : "Salvar"}</Button>
          <Button type="submit" value="enviar" disabled={salvando || !pronto}><MessageCircle size={16} /> Salvar e enviar</Button>
        </div>
      </form>
      {envio && (
        <JanelaMensagem
          titulo={`Enviar relatório para ${envio.empresa}`}
          telefone={envio.telefone}
          mensagem={() => mensagemDeRelatorio(envio, `${window.location.origin}/relatorio/${envio.token}`)}
          aoFechar={() => setEnvio(undefined)}
        />
      )}
    </Card>
  );
}
