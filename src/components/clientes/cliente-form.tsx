"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { Button, Card, CardHeader, Input, Select, Textarea } from "@/components/ui";
import { salvarCliente, type EstadoForm } from "@/app/(app)/clientes/actions";
import { enviarSemLimpar, usePronto } from "@/lib/formulario";
import { CANAL_LABEL, cn } from "@/lib/utils";

export type ClienteFormValores = {
  empresa: string;
  responsavel: string;
  segmento: string;
  email: string;
  whatsapp: string;
  instagram: string;
  status: string;
  inicio: string;
  vencimentoDia: string;
  valorMensal: string;
  servicos: string[];
  canais: string[];
  paleta: string[];
  briefing: {
    publico: string; objetivos: string; tomDeVoz: string; diferenciais: string; concorrentes: string; pilares: string[];
    beneficios: string; cuidados: string; evitar: string;
  };
  permuta: boolean;
  permutaDescricao: string;
};

export const VAZIO: ClienteFormValores = {
  empresa: "", responsavel: "", segmento: "", email: "", whatsapp: "", instagram: "", status: "ativo",
  inicio: "", vencimentoDia: "", valorMensal: "", servicos: [], canais: [], paleta: [],
  briefing: { publico: "", objetivos: "", tomDeVoz: "", diferenciais: "", concorrentes: "", pilares: [], beneficios: "", cuidados: "", evitar: "" },
  permuta: false, permutaDescricao: "",
};

const CANAIS = { ...CANAL_LABEL, youtube: "YouTube" };
const ROTULOS: Record<string, string> = {
  empresa: "Empresa", responsavel: "Responsável", segmento: "Segmento", email: "E-mail", whatsapp: "WhatsApp",
  instagram: "Instagram", publico: "Público-alvo", objetivos: "Objetivo principal", diferenciais: "Diferencial", tomDeVoz: "Tom de voz",
  concorrentes: "Concorrentes", beneficios: "Como melhora a vida do cliente", cuidados: "Detalhes para o conteúdo",
  evitar: "O que não quer ver no perfil", permutaDescricao: "Descrição da permuta", pilares: "Pilares editoriais", valorMensal: "Valor mensal", vencimentoDia: "Dia do vencimento",
  inicio: "Início do contrato", servicos: "Serviços", canais: "Redes sociais", paleta: "Paleta",
};
const PALETA_PADRAO = ["#531b24", "#6a2931", "#c6b7a2", "#f3ece2"];

export function ClienteForm({ id, valores = VAZIO }: { id?: string; valores?: ClienteFormValores }) {
  const [estado, acao, salvando] = useActionState<EstadoForm, FormData>(salvarCliente.bind(null, id ?? null), undefined);
  // O Next mantém outras telas escondidas na página, então os ids precisam ser únicos
  const uid = useId();
  const pronto = usePronto();
  const erroDe = (campo: string) => estado?.campos?.[campo];
  const paleta = valores.paleta.length ? valores.paleta : [];

  return (
    <form onSubmit={enviarSemLimpar(acao)} className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <Card>
          <CardHeader title="Dados do cliente" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Campo nome={`${uid}empresa`} rotulo="Empresa *" erro={erroDe("empresa")} className="sm:col-span-2">
              <Input id={`${uid}empresa`} name="empresa" required minLength={2} defaultValue={valores.empresa} />
            </Campo>
            <Campo nome={`${uid}responsavel`} rotulo="Responsável" erro={erroDe("responsavel")}>
              <Input id={`${uid}responsavel`} name="responsavel" defaultValue={valores.responsavel} />
            </Campo>
            <Campo nome={`${uid}segmento`} rotulo="Segmento" erro={erroDe("segmento")}>
              <Input id={`${uid}segmento`} name="segmento" placeholder="Ex.: Cafeteria" defaultValue={valores.segmento} />
            </Campo>
            <Campo nome={`${uid}email`} rotulo="E-mail" erro={erroDe("email")}>
              <Input id={`${uid}email`} name="email" type="email" defaultValue={valores.email} />
            </Campo>
            <Campo nome={`${uid}whatsapp`} rotulo="WhatsApp" erro={erroDe("whatsapp")}>
              <Input id={`${uid}whatsapp`} name="whatsapp" inputMode="tel" placeholder="(48) 99999-9999" defaultValue={valores.whatsapp} />
            </Campo>
            <Campo nome={`${uid}instagram`} rotulo="Instagram" erro={erroDe("instagram")}>
              <Input id={`${uid}instagram`} name="instagram" placeholder="@perfil" defaultValue={valores.instagram} />
            </Campo>
            <Campo nome={`${uid}status`} rotulo="Status">
              <Select id={`${uid}status`} name="status" defaultValue={valores.status} className="w-full">
                <option value="ativo">Ativo</option>
                <option value="pausado">Pausado</option>
                <option value="inativo">Inativo</option>
              </Select>
            </Campo>
          </div>
        </Card>

        <Card>
          <CardHeader title="Briefing" sub="Também é o contexto que a IA vai usar para este cliente" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Campo nome={`${uid}publico`} rotulo="Público-alvo" erro={erroDe("publico")} className="sm:col-span-2">
              <Textarea id={`${uid}publico`} name="publico" rows={2} defaultValue={valores.briefing.publico} />
            </Campo>
            <Campo nome={`${uid}objetivos`} rotulo="Qual o principal objetivo que o cliente espera alcançar ao contratar ou adquirir esse serviço/produto?" erro={erroDe("objetivos")} className="sm:col-span-2">
              <Textarea id={`${uid}objetivos`} name="objetivos" rows={3} maxLength={1000} defaultValue={valores.briefing.objetivos} />
            </Campo>
            <Campo nome={`${uid}beneficios`} rotulo="Como esse serviço melhora a vida do cliente?" erro={erroDe("beneficios")} className="sm:col-span-2">
              <Textarea id={`${uid}beneficios`} name="beneficios" rows={3} maxLength={1000} defaultValue={valores.briefing.beneficios} />
            </Campo>
            <Campo nome={`${uid}diferenciais`} rotulo="O que diferencia seu produto/serviço?" erro={erroDe("diferenciais")} className="sm:col-span-2">
              <Textarea id={`${uid}diferenciais`} name="diferenciais" rows={3} maxLength={1000} defaultValue={valores.briefing.diferenciais} />
            </Campo>
            <Campo nome={`${uid}concorrentes`} rotulo="Concorrentes" erro={erroDe("concorrentes")}>
              <Textarea id={`${uid}concorrentes`} name="concorrentes" rows={2} maxLength={1000} placeholder="Nomes ou @ dos concorrentes" defaultValue={valores.briefing.concorrentes} />
            </Campo>
            <Campo nome={`${uid}tomDeVoz`} rotulo="Tom de voz" erro={erroDe("tomDeVoz")}>
              <Input id={`${uid}tomDeVoz`} name="tomDeVoz" placeholder="Ex.: acolhedor e bem-humorado" defaultValue={valores.briefing.tomDeVoz} />
            </Campo>
            <Campo nome={`${uid}cuidados`} rotulo="Algum detalhe ou aspecto específico que você gostaria que fosse levado em consideração na criação de conteúdo para a sua marca?" erro={erroDe("cuidados")} className="sm:col-span-2">
              <Textarea id={`${uid}cuidados`} name="cuidados" rows={3} maxLength={1500} defaultValue={valores.briefing.cuidados} />
            </Campo>
            <Campo nome={`${uid}evitar`} rotulo="O que você NÃO quer ver no seu perfil?" erro={erroDe("evitar")} className="sm:col-span-2">
              <Textarea id={`${uid}evitar`} name="evitar" rows={2} maxLength={1500} placeholder="Ex.: memes, fotos de banco de imagem, falar de preço" defaultValue={valores.briefing.evitar} />
            </Campo>
            <Campo nome={`${uid}pilares`} rotulo="Pilares editoriais (separados por vírgula)" erro={erroDe("pilares")} className="sm:col-span-2">
              <Input id={`${uid}pilares`} name="pilares" placeholder="Produto, Bastidores, Comunidade" defaultValue={valores.briefing.pilares.join(", ")} />
            </Campo>
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader title="Contrato" />
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-1">
            <Campo nome={`${uid}valorMensal`} rotulo="Valor mensal (R$)" erro={erroDe("valorMensal")}>
              <Input id={`${uid}valorMensal`} name="valorMensal" inputMode="decimal" placeholder="1800,00" defaultValue={valores.valorMensal} />
            </Campo>
            <Campo nome={`${uid}vencimentoDia`} rotulo="Dia do vencimento" erro={erroDe("vencimentoDia")}>
              <Input id={`${uid}vencimentoDia`} name="vencimentoDia" type="number" min={1} max={31} defaultValue={valores.vencimentoDia} />
            </Campo>
            <Campo nome={`${uid}inicio`} rotulo="Início do contrato" erro={erroDe("inicio")}>
              <Input id={`${uid}inicio`} name="inicio" type="date" defaultValue={valores.inicio} />
            </Campo>
            <label className="flex items-start gap-2 rounded-lg border border-zinc-200 px-3 py-2.5 text-sm sm:col-span-2 xl:col-span-1 dark:border-zinc-700">
              <input type="checkbox" name="permuta" defaultChecked={valores.permuta} className="mt-0.5 h-4 w-4 accent-vinho" />
              <span>
                Paga com permuta
                <span className="block text-xs text-zinc-500">A mensalidade entra no financeiro como permuta, fora dos totais em dinheiro. Use o valor mensal como o equivalente combinado.</span>
              </span>
            </label>
            <Campo nome={`${uid}permutaDescricao`} rotulo="O que o cliente oferece na permuta" erro={erroDe("permutaDescricao")} className="sm:col-span-2 xl:col-span-1">
              <Input id={`${uid}permutaDescricao`} name="permutaDescricao" maxLength={300} placeholder="Ex.: 1 jantar para 2 por mês" defaultValue={valores.permutaDescricao} />
            </Campo>
            <Campo nome={`${uid}servicos`} rotulo="Serviços incluídos (um por linha)" erro={erroDe("servicos")} className="sm:col-span-2 xl:col-span-1">
              <Textarea id={`${uid}servicos`} name="servicos" rows={3} placeholder={"12 posts/mês\nRelatório mensal"} defaultValue={valores.servicos.join("\n")} />
            </Campo>
          </div>
        </Card>

        <Card>
          <CardHeader title="Redes sociais" />
          <fieldset className="grid grid-cols-2 gap-2 p-5">
            <legend className="sr-only">Redes atendidas</legend>
            {Object.entries(CANAIS).map(([k, v]) => (
              <label key={k} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700">
                <input type="checkbox" name="canais" value={k} defaultChecked={valores.canais.includes(k)} className="h-4 w-4 accent-vinho" />
                {v}
              </label>
            ))}
          </fieldset>
        </Card>

        <Card>
          <CardHeader title="Paleta da marca" sub="Deixe em branco se ainda não tiver" />
          <div className="grid grid-cols-4 gap-3 p-5">
            {[0, 1, 2, 3].map((i) => (
              <CorOpcional key={i} valor={paleta[i]} padrao={PALETA_PADRAO[i]} />
            ))}
          </div>
        </Card>

        {/* Junto do botão: no celular, um aviso no topo ficava fora da tela */}
        {estado?.erro && !salvando && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            <p>{estado.erro}</p>
            {estado.campos && (
              <ul className="mt-1 list-disc pl-5">
                {Object.entries(estado.campos).map(([campo, texto]) => (
                  <li key={campo}>{ROTULOS[campo] ?? campo}: {texto}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="flex gap-2">
          <Link
            href={id ? `/clientes/${id}` : "/clientes"}
            className="btn-secondary inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-zinc-200 bg-[#fffdfa] px-4 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900"
          >
            Cancelar
          </Link>
          <Button type="submit" className="flex-1" disabled={salvando || !pronto}>
            {salvando ? "Salvando…" : id ? "Salvar alterações" : "Cadastrar cliente"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Campo({ nome, rotulo, erro, className, children }: { nome: string; rotulo: string; erro?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={nome} className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">{rotulo}</label>
      <div className={cn(erro && "[&_input]:border-rose-400 [&_textarea]:border-rose-400")}>{children}</div>
      {erro && <p className="mt-1 text-xs text-rose-600">{erro}</p>}
    </div>
  );
}

// Cor da paleta que só é enviada se a pessoa marcar a caixinha
function CorOpcional({ valor, padrao }: { valor?: string; padrao: string }) {
  return (
    <label className="flex flex-col items-center gap-1.5 text-[11px] text-zinc-500">
      <input type="color" defaultValue={valor ?? padrao} className="h-10 w-full cursor-pointer rounded-lg border border-zinc-200 bg-transparent dark:border-zinc-700"
        onChange={(e) => {
          const chk = e.currentTarget.parentElement?.querySelector<HTMLInputElement>("input[type=checkbox]");
          const oculto = e.currentTarget.parentElement?.querySelector<HTMLInputElement>("input[type=hidden]");
          if (chk) chk.checked = true;
          if (oculto) { oculto.value = e.currentTarget.value; oculto.disabled = false; }
        }} />
      <input type="hidden" name="paleta" defaultValue={valor ?? padrao} disabled={!valor} />
      <span className="flex items-center gap-1">
        <input type="checkbox" defaultChecked={!!valor} className="accent-vinho"
          onChange={(e) => {
            const oculto = e.currentTarget.closest("label")?.querySelector<HTMLInputElement>("input[type=hidden]");
            if (oculto) oculto.disabled = !e.currentTarget.checked;
          }} />
        usar
      </span>
    </label>
  );
}

// Re-exporta para quem só precisa do tipo
export type { EstadoForm };
