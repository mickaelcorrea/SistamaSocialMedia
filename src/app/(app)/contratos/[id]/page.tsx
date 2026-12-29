import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Biblioteca } from "@/components/biblioteca";
import { AcoesContrato } from "@/components/contratos/acoes";
import { EditorContrato } from "@/components/contratos/editor";
import { FolhaContrato } from "@/components/contratos/folha";
import { NovaVisita } from "@/components/nova-visita";
import { Badge, Card, CardHeader } from "@/components/ui";
import { hojeSP } from "@/lib/conteudo-ui";
import { descreverPrazo, diasParaAvisar, ROTULO, textoDoPrazo } from "@/lib/contrato";
import { dataLonga } from "@/lib/utils";
import { pode } from "@/lib/permissions";
import { arquivosConfigurados } from "@/server/arquivos";
import { listarArquivos } from "@/server/biblioteca";
import { listarClientes } from "@/server/clientes";
import { obterContexto } from "@/server/contexto";
import { obterContrato } from "@/server/contratos";

export default async function ContratoPage({ params }: PageProps<"/contratos/[id]">) {
  const { id } = await params;
  const ctx = await obterContexto();
  if (!pode(ctx.papel, "contrato", "read")) notFound();
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const c = await obterContrato(ator, id);
  if (!c) notFound();
  const podeEditar = pode(ctx.papel, "contrato", "update");
  const editando = c.status === "rascunho" && podeEditar;
  const [clientes, arquivos] = await Promise.all([editando ? listarClientes(ator) : [], listarArquivos(ator, { clienteId: c.clienteId })]);
  const dias = diasParaAvisar(c, hojeSP());

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <Link href="/contratos" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft size={16} /> Contratos</Link>
        <Badge cor={ROTULO[c.status].cor}>{ROTULO[c.status].label}</Badge>
        {dias !== null && <Badge cor={dias < 0 ? "rose" : "amber"}>{textoDoPrazo(dias)}</Badge>}
        <Link href={`/clientes/${c.clienteId}`} className="text-sm font-medium text-brand-600 dark:text-brand-300">{c.empresa}</Link>
        <span className="text-sm text-zinc-500">· desde {dataLonga(c.inicio)} · {descreverPrazo(c.inicio, c.fim)}</span>
      </div>
      <NovaVisita>
        <AcoesContrato key={c.status} id={c.id} status={c.status} podeEditar={podeEditar} podeExcluir={pode(ctx.papel, "contrato", "delete")} />
      </NovaVisita>
      {editando ? (
        <NovaVisita>
          <EditorContrato
            id={c.id}
            agencia={ctx.organizacao.nome}
            documentoAgencia={ctx.organizacao.documento}
            valores={{ clienteId: c.clienteId, titulo: c.titulo, inicio: c.inicio, fim: c.fim ?? "", valorCentavos: c.valorCentavos, texto: c.texto }}
            clientes={clientes.map((x) => ({ id: x.id, empresa: x.empresa, responsavel: x.responsavel, valorCentavos: x.valorMensalCentavos, dia: x.vencimentoDia, servicos: x.servicos }))}
          />
        </NovaVisita>
      ) : (
        <div className="max-w-3xl print:max-w-none">
          <FolhaContrato
            agencia={ctx.organizacao.nome}
            empresa={c.empresa}
            titulo={c.titulo}
            texto={c.texto}
            aceite={c.assinadoEm ? { nome: c.assinanteNome, documento: c.assinanteDocumento, quando: c.assinadoEm.toISOString() } : null}
          />
        </div>
      )}
      <Card className="mt-6 max-w-3xl print:hidden">
        <CardHeader title="Contratos em PDF deste cliente" sub="Guarde aqui o arquivo assinado. Ele fica na pasta Contratos do cliente." />
        <Biblioteca
          clienteFixo={c.clienteId}
          pastaFixa="Contratos"
          arquivos={arquivos.filter((a) => a.pasta === "Contratos")}
          clientes={[]}
          podeEnviar={pode(ctx.papel, "arquivo", "create")}
          podeExcluir={pode(ctx.papel, "arquivo", "delete")}
          ligado={arquivosConfigurados()}
        />
      </Card>
    </>
  );
}
