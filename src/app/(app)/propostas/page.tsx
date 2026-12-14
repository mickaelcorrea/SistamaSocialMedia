import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Card, CardHeader, Empty, LinkButton, PageHeader } from "@/components/ui";
import { Catalogo } from "@/components/propostas/acoes";
import { hojeSP } from "@/lib/conteudo-ui";
import { pode } from "@/lib/permissions";
import { rotulo, totais } from "@/lib/proposta";
import { brlCentavos, dataCurta } from "@/lib/utils";
import { obterContexto } from "@/server/contexto";
import { listarPropostas, listarServicos } from "@/server/propostas";

export default async function PropostasPage() {
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "proposta", "read")) {
    return (
      <>
        <PageHeader title="Propostas" />
        <Card><Empty>O seu acesso não inclui as propostas da agência.</Empty></Card>
      </>
    );
  }
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [lista, servicos] = await Promise.all([listarPropostas(ator), listarServicos(ator)]);
  const hoje = hojeSP();
  const esperando = lista.filter((p) => p.status === "enviada" && p.validade >= hoje).length;

  return (
    <>
      <PageHeader
        title="Propostas"
        sub={esperando ? `${esperando} esperando resposta` : "Monte, envie pelo WhatsApp e receba o aceite por link"}
        actions={pode(ctx.papel, "proposta", "create") && <LinkButton href="/propostas/nova"><Plus size={16} /> Nova proposta</LinkButton>}
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="min-w-0 self-start xl:col-span-2">
          <CardHeader title="Todas as propostas" />
          {lista.length === 0 ? <Empty>Nenhuma proposta ainda.</Empty> : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {lista.map((p) => {
                const r = rotulo(p, hoje);
                const t = totais(p.itens);
                return (
                  <li key={p.id}>
                    <Link href={`/propostas/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.empresa}</p>
                        <p className="truncate text-xs text-zinc-500">{p.titulo} · vale até {dataCurta(p.validade)}</p>
                      </div>
                      <div className="text-right">
                        <p className="whitespace-nowrap text-sm tabular-nums">{t.mensal ? `${brlCentavos(t.mensal)}/mês` : brlCentavos(t.unico)}</p>
                        <Badge cor={r.cor}>{r.label}</Badge>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Catalogo servicos={servicos} podeEditar={pode(ctx.papel, "proposta", "update")} />
      </div>
    </>
  );
}
