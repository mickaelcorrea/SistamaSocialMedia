import { FileSignature, Download, Upload } from "lucide-react";
import { Badge, Button, Card, ClienteLogo, PageHeader } from "@/components/ui";
import { HOJE, clientes } from "@/lib/mock";
import { brl, dataCurta, diffDias, somaDias } from "@/lib/utils";

export default function ContratosPage() {
  const contratos = clientes.map((c, i) => {
    const fim = somaDias(c.inicio, 365 * (Math.floor(diffDias(HOJE, c.inicio) / 365) + 1));
    return { c, fim, diasParaFim: diffDias(fim, HOJE), assinado: i !== 4 };
  });

  return (
    <>
      <PageHeader title="Contratos" sub="Gerados a partir de propostas aprovadas ou enviados manualmente" actions={<><Button variant="secondary"><Upload size={16} /> Enviar PDF</Button><Button><FileSignature size={16} /> Novo contrato</Button></>} />
      <Card>
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {contratos.map(({ c, fim, diasParaFim, assinado }) => (
            <li key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <ClienteLogo nome={c.empresa} cor={c.cor} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Prestação de serviços — {c.empresa}</p>
                <p className="text-xs text-zinc-500">
                  {brl(c.valor)}/mês · início {dataCurta(c.inicio)} · renova em {dataCurta(fim)}
                </p>
              </div>
              {diasParaFim <= 60 && <Badge cor="amber">Termina em {diasParaFim} dias</Badge>}
              <Badge cor={assinado ? "emerald" : "zinc"}>{assinado ? "assinado" : "aguardando assinatura"}</Badge>
              <Button size="sm" variant="ghost"><Download size={14} /> PDF</Button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
