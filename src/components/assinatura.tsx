"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";
import { desfazerPagamentoAction, excluirAgenciaAction, registrarPagamentoAction, salvarPlanoAction } from "@/app/admin/actions";
import { Button, Card, CardHeader, Input, Select } from "@/components/ui";
import { lerValor } from "@/lib/financeiro";
import { usePronto } from "@/lib/formulario";
import { PLANOS, type AssinaturaVista, type Ciclo, type IdPlano } from "@/lib/planos";
import { brlCentavos, dataLonga } from "@/lib/utils";

const rotulo = "block text-xs font-medium text-zinc-600 dark:text-zinc-400 [&>input]:mt-1.5 [&>input]:font-normal [&>select]:mt-1.5 [&>select]:w-full [&>select]:font-normal";
const emTexto = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, useGrouping: false });
const emCentavos = (texto: string) => Math.round(lerValor(texto) * 100);
const tabela = (plano: IdPlano, ciclo: Ciclo) => emTexto(PLANOS.find((p) => p.id === plano)![ciclo] * 100);

function useEnvio() {
  const pronto = usePronto();
  const [erro, setErro] = useState<string>();
  const [ok, setOk] = useState(false);
  const [enviando, iniciar] = useTransition();
  const enviar = (fn: () => Promise<{ erro?: string }>) =>
    iniciar(async () => {
      setOk(false);
      const r = await fn().catch(() => ({ erro: "Sem conexão. Tente novamente." }));
      setErro(r.erro);
      setOk(!r.erro);
    });
  return { enviar, enviando, travado: enviando || !pronto, erro, ok };
}

export function FormPlano({ id, atual }: { id: string; atual: AssinaturaVista | null }) {
  const [plano, setPlano] = useState<IdPlano>(atual?.plano ?? "pro");
  const [ciclo, setCiclo] = useState<Ciclo>(atual?.ciclo ?? "mensal");
  const [valor, setValor] = useState(atual ? emTexto(atual.valorCentavos) : tabela("pro", "mensal"));
  const { enviar, enviando, travado, erro, ok } = useEnvio();

  function trocar(p: IdPlano, c: Ciclo) {
    setPlano(p);
    setCiclo(c);
    setValor(tabela(p, c));
  }
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cancelada = new FormData(e.currentTarget).has("cancelada");
    // Campo vazio viraria zero, que significa cortesia
    enviar(async () => (/\d/.test(valor) ? salvarPlanoAction(id, { plano, ciclo, valorCentavos: emCentavos(valor), cancelada }) : { erro: "Escreva o valor. Use 0 para cortesia." }));
  }

  return (
    <Card>
      <CardHeader title="Plano" sub="O valor já vem com o preço da tabela, mas você pode mudar. Use 0 para cortesia." />
      <form onSubmit={salvar} className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={rotulo}>Plano
            <Select value={plano} onChange={(e) => trocar(e.target.value as IdPlano, ciclo)}>{PLANOS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</Select>
          </label>
          <label className={rotulo}>Cobrança
            <Select value={ciclo} onChange={(e) => trocar(plano, e.target.value as Ciclo)}><option value="mensal">Mensal</option><option value="anual">Anual</option></Select>
          </label>
          <label className={rotulo}>{ciclo === "anual" ? "Valor por ano (R$)" : "Valor por mês (R$)"}
            <Input inputMode="decimal" required value={valor} onChange={(e) => setValor(e.target.value)} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="cancelada" defaultChecked={atual?.cancelada} className="accent-vinho" /> Cancelado</label>
        {erro && <p role="alert" className="text-sm text-rose-600">{erro}</p>}
        {ok && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">Plano salvo.</p>}
        <Button type="submit" disabled={travado}>{enviando ? "Salvando…" : "Salvar plano"}</Button>
      </form>
    </Card>
  );
}

export function FormPagamento({ id, valorCentavos, hoje, ate }: { id: string; valorCentavos: number; hoje: string; ate: string }) {
  const { enviar, enviando, travado, erro } = useEnvio();
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    enviar(() => registrarPagamentoAction(id, { valorCentavos: emCentavos(String(f.get("valor"))), pagoEm: String(f.get("pagoEm")), ate: String(f.get("ate")) }));
  }
  return (
    <Card>
      <CardHeader title="Registrar pagamento" sub="Use quando o Pix ou a transferência cair na sua conta" />
      <form onSubmit={salvar} className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={rotulo}>Valor recebido (R$)<Input name="valor" inputMode="decimal" required defaultValue={emTexto(valorCentavos)} /></label>
          <label className={rotulo}>Recebido em<Input name="pagoEm" type="date" required defaultValue={hoje} /></label>
          <label className={rotulo}>Fica pago até<Input name="ate" type="date" required defaultValue={ate} /></label>
        </div>
        {erro && <p role="alert" className="text-sm text-rose-600">{erro}</p>}
        <Button type="submit" disabled={travado}>{enviando ? "Salvando…" : "Marcar como pago"}</Button>
      </form>
    </Card>
  );
}

export function Pagamentos({ id, lista }: { id: string; lista: { id: string; valorCentavos: number; pagoEm: string; ate: string }[] }) {
  const { enviar, travado, erro } = useEnvio();
  return (
    <Card>
      <CardHeader title="Pagamentos recebidos" />
      {erro && <p role="alert" className="px-5 pt-4 text-sm text-rose-600">{erro}</p>}
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {lista.map((p, i) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-medium tabular-nums">{brlCentavos(p.valorCentavos)}</p>
              <p className="text-xs text-zinc-500">Recebido em {dataLonga(p.pagoEm)}, pago até {dataLonga(p.ate)}</p>
            </div>
            {i === 0 && (
              <Button type="button" size="sm" variant="ghost" disabled={travado} onClick={() => window.confirm("Desfazer este pagamento? O vencimento volta para a data anterior.") && enviar(() => desfazerPagamentoAction(id, p.id))}>
                <Undo2 size={14} /> Desfazer
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function ExcluirAgencia({ id, nome }: { id: string; nome: string }) {
  const router = useRouter();
  const { enviar, enviando, travado, erro } = useEnvio();
  function excluir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const digitado = String(new FormData(e.currentTarget).get("nome"));
    enviar(async () => {
      const r = await excluirAgenciaAction(id, digitado);
      if (!r.erro) router.replace("/admin");
      return r;
    });
  }
  return (
    <Card>
      <CardHeader title="Excluir agência" sub="Só para agências de teste, sem clientes, propostas, lançamentos ou pagamentos. Não tem volta." />
      <form onSubmit={excluir} className="space-y-4 p-5">
        <label className={rotulo}>Digite {nome} para confirmar<Input name="nome" required autoComplete="off" /></label>
        {erro && <p role="alert" className="text-sm text-rose-600">{erro}</p>}
        <Button type="submit" variant="danger" disabled={travado}>{enviando ? "Excluindo…" : "Excluir agência"}</Button>
      </form>
    </Card>
  );
}
