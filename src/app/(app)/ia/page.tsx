"use client";

import { useState } from "react";
import { Sparkles, Copy, CalendarPlus, RefreshCw, Lightbulb, Film, Images, Hash, Megaphone, PenLine } from "lucide-react";
import { Badge, Button, Card, CardHeader, Label, PageHeader, Progress, Select, Textarea } from "@/components/ui";
import { clientes, getCliente, organizacao } from "@/lib/mock";
import { cn } from "@/lib/utils";

const FERRAMENTAS = [
  { id: "ideias", label: "Ideias de conteúdo", icon: Lightbulb, custo: 5 },
  { id: "calendario", label: "Calendário do mês", icon: CalendarPlus, custo: 20 },
  { id: "legenda", label: "Legenda", icon: PenLine, custo: 2 },
  { id: "reels", label: "Roteiro de Reels", icon: Film, custo: 4 },
  { id: "carrossel", label: "Texto de carrossel", icon: Images, custo: 4 },
  { id: "hashtags", label: "CTAs e hashtags", icon: Hash, custo: 1 },
  { id: "campanha", label: "Campanha sazonal", icon: Megaphone, custo: 10 },
  { id: "revisar", label: "Revisar texto", icon: RefreshCw, custo: 1 },
];

// Respostas fictícias: no produto real, viriam da API de IA com o briefing como contexto
function respostaFake(ferramenta: string, clienteId: string, pedido: string) {
  const c = getCliente(clienteId)!;
  const tema = pedido || "o próximo mês";
  switch (ferramenta) {
    case "ideias":
      return c.briefing.pilares.map((p, i) => ({
        titulo: [`${p}: o que pouca gente sabe`, `Um dia na ${c.empresa}`, `Perguntas frequentes sobre ${p.toLowerCase()}`, `Antes e depois em 15 segundos`][i % 4],
        detalhe: `Pilar ${p} · ${["Reels", "Carrossel", "Stories", "Post"][i % 4]} · foco em ${tema}`,
      }));
    case "reels":
      return [
        { titulo: "Gancho (0–3s)", detalhe: `“Você ainda ${c.segmento === "Cafeteria" ? "toma café sem saber de onde ele vem" : "comete esse erro"}?”` },
        { titulo: "Desenvolvimento (3–20s)", detalhe: `Mostrar ${c.briefing.diferenciais.toLowerCase()} em 3 cortes rápidos.` },
        { titulo: "Prova (20–25s)", detalhe: "Depoimento curto ou bastidor real." },
        { titulo: "CTA (25–30s)", detalhe: "“Salva esse vídeo e manda pra quem precisa ver.”" },
      ];
    default:
      return [
        {
          titulo: "Sugestão",
          detalhe: `${tema.charAt(0).toUpperCase() + tema.slice(1)} ✨ Na ${c.empresa}, a gente acredita que ${c.briefing.diferenciais.toLowerCase()} Vem conferir!\n\nTom aplicado: ${c.briefing.tomDeVoz.toLowerCase()}`,
        },
      ];
  }
}

export default function IAPage() {
  const [ferramenta, setFerramenta] = useState("ideias");
  const [clienteId, setClienteId] = useState("c1");
  const [pedido, setPedido] = useState("");
  const [gerando, setGerando] = useState(false);
  const [resultado, setResultado] = useState<{ titulo: string; detalhe: string }[] | null>(null);
  const [creditos, setCreditos] = useState(organizacao.uso.creditosIA);
  const cli = getCliente(clienteId)!;
  const custo = FERRAMENTAS.find((f) => f.id === ferramenta)!.custo;

  function gerar() {
    setGerando(true);
    setResultado(null);
    setTimeout(() => {
      setResultado(respostaFake(ferramenta, clienteId, pedido));
      setCreditos((c) => c + custo);
      setGerando(false);
    }, 1100);
  }

  return (
    <>
      <PageHeader title="Assistente de IA" sub="Gera textos usando o briefing, o público e o tom de voz de cada cliente" />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Card className="p-5">
            <Label>Cliente</Label>
            <Select value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="w-full">
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.empresa}</option>)}
            </Select>
            <div className="mt-4 space-y-2 rounded-lg bg-zinc-50 p-3 text-xs dark:bg-zinc-800/60">
              <p className="font-medium text-zinc-700 dark:text-zinc-300">Contexto enviado à IA</p>
              <p><span className="text-zinc-500">Público:</span> {cli.briefing.publico}</p>
              <p><span className="text-zinc-500">Tom:</span> {cli.briefing.tomDeVoz}</p>
              <p><span className="text-zinc-500">Objetivo:</span> {cli.briefing.objetivos}</p>
            </div>
          </Card>
          <Card className="p-5">
            <div className="mb-2 flex justify-between text-sm">
              <span>Créditos de IA</span>
              <span className="tabular-nums text-zinc-500">{creditos} / {organizacao.limites.creditosIA}</span>
            </div>
            <Progress valor={creditos} max={organizacao.limites.creditosIA} />
            <p className="mt-2 text-xs text-zinc-500">Renova em 1º de janeiro · plano {organizacao.plano}</p>
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-2">
          <Card className="p-5">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FERRAMENTAS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setFerramenta(id)}
                  className={cn(
                    "flex flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition",
                    ferramenta === id
                      ? "border-brand-400 bg-brand-50 text-brand-800 dark:border-brand-600 dark:bg-brand-900/40 dark:text-brand-100"
                      : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700",
                  )}
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-5">
              <Label>O que você precisa?</Label>
              <Textarea rows={3} value={pedido} onChange={(e) => setPedido(e.target.value)} placeholder="Ex.: promoção de Natal com foco em presentes até R$ 100" />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-zinc-500">Custa {custo} crédito{custo > 1 ? "s" : ""}</span>
              <Button onClick={gerar} disabled={gerando}>
                <Sparkles size={16} /> {gerando ? "Gerando…" : "Gerar"}
              </Button>
            </div>
          </Card>

          {(gerando || resultado) && (
            <Card>
              <CardHeader
                title="Resultado"
                sub="Revise antes de salvar. Nada é publicado sem aprovação humana."
                action={<Badge cor="brand"><Sparkles size={12} /> IA</Badge>}
              />
              {gerando ? (
                <div className="space-y-3 p-5">
                  {[1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />)}
                </div>
              ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {resultado!.map((r, i) => (
                    <li key={i} className="flex items-start gap-4 px-5 py-4">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{r.titulo}</p>
                        <p className="mt-1 whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-400">{r.detalhe}</p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button size="sm" variant="ghost" aria-label="Copiar"><Copy size={14} /></Button>
                        <Button size="sm" variant="secondary">Usar no conteúdo</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
