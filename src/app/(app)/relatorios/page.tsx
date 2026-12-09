"use client";

import { useState } from "react";
import { Download, TrendingUp, TrendingDown, Eye, Heart, MousePointerClick, UserPlus } from "lucide-react";
import { ArtePreview, Button, Card, CardHeader, PageHeader, Select, StatCard, Textarea, Label } from "@/components/ui";
import { LineChart } from "@/components/charts";
import { clientes, getCliente, getConteudo, metricas } from "@/lib/mock";

function Variacao({ atual, anterior }: { atual: number; anterior: number }) {
  const pct = ((atual - anterior) / anterior) * 100;
  const sobe = pct >= 0;
  return (
    <span className={sobe ? "text-emerald-600" : "text-rose-600"}>
      {sobe ? <TrendingUp size={12} className="inline" /> : <TrendingDown size={12} className="inline" />} {sobe ? "+" : ""}
      {pct.toFixed(1)}% vs. mês anterior
    </span>
  );
}

export default function RelatoriosPage() {
  const [clienteId, setClienteId] = useState("c1");
  const [gerado, setGerado] = useState(false);
  const cli = getCliente(clienteId)!;
  const seg = metricas.seguidores;

  return (
    <>
      <PageHeader
        title="Relatórios"
        sub="Métricas por cliente, com exportação em PDF personalizado"
        actions={
          <>
            <Select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.empresa}</option>)}
            </Select>
            <Select defaultValue="nov">
              <option value="nov">Novembro 2026</option>
              <option value="out">Outubro 2026</option>
              <option value="tri">Últimos 3 meses</option>
            </Select>
            <Button onClick={() => setGerado(true)}>
              <Download size={16} /> Gerar PDF
            </Button>
          </>
        }
      />

      {gerado && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          Relatório de novembro da {cli.empresa} gerado com a identidade visual da agência. (No protótipo o download é simulado.)
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Seguidores" valor={seg[seg.length - 1].toLocaleString("pt-BR")} detalhe={<Variacao atual={seg[5]} anterior={seg[4]} />} icon={<UserPlus size={18} />} tom="brand" />
        <StatCard label="Alcance" valor={metricas.alcance.toLocaleString("pt-BR")} detalhe={<Variacao atual={metricas.alcance} anterior={metricas.alcanceAnterior} />} icon={<Eye size={18} />} />
        <StatCard label="Taxa de engajamento" valor={`${metricas.engajamento}%`} detalhe={<Variacao atual={metricas.engajamento} anterior={metricas.engajamentoAnterior} />} icon={<Heart size={18} />} tom="rose" />
        <StatCard label="Cliques no link" valor={metricas.cliquesLink} detalhe={`${metricas.visitasPerfil.toLocaleString("pt-BR")} visitas ao perfil`} icon={<MousePointerClick size={18} />} tom="emerald" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Crescimento de seguidores" sub="Últimos 6 meses · dados via API do Instagram (simulados)" />
          <div className="p-5">
            <LineChart valores={seg} labels={["Jun", "Jul", "Ago", "Set", "Out", "Nov"]} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Melhores publicações" />
          <ul className="space-y-3 p-5">
            {metricas.melhores.map((id, i) => {
              const p = getConteudo(id)!;
              return (
                <li key={id} className="flex items-center gap-3">
                  <ArtePreview cor={cli.cor} titulo="" formato={p.formato} className="h-14 w-14 shrink-0 p-1" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.titulo}</p>
                    <p className="text-xs text-zinc-500">{[1840, 1320, 980][i]} interações · {[12.4, 9.1, 7.6][i]}k alcance</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="Análise para o cliente" sub="Entra no PDF junto com as métricas" />
          <div className="grid gap-4 p-5 md:grid-cols-3">
            <div>
              <Label>Pontos positivos</Label>
              <Textarea rows={4} defaultValue="Reels de bastidores tiveram o maior alcance do mês. Crescimento de 3,9% em seguidores." />
            </div>
            <div>
              <Label>O que melhorar</Label>
              <Textarea rows={4} defaultValue="Stories com enquete tiveram baixa resposta. Testar caixinha de perguntas." />
            </div>
            <div>
              <Label>Recomendações</Label>
              <Textarea rows={4} defaultValue="Aumentar a frequência de Reels para 2 por semana e reforçar o pilar Comunidade." />
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
