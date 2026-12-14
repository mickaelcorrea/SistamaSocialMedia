import { PageHeader } from "@/components/ui";
import { Biblioteca } from "@/components/biblioteca";
import { tamanhoLegivel } from "@/lib/arquivo-ui";
import { pode } from "@/lib/permissions";
import { arquivosConfigurados } from "@/server/arquivos";
import { LIMITE_LISTA, listarArquivos } from "@/server/biblioteca";
import { listarClientes } from "@/server/clientes";
import { obterContexto } from "@/server/contexto";

export default async function BibliotecaPage() {
  const ctx = await obterContexto();
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [arquivos, clientes] = await Promise.all([listarArquivos(ator), listarClientes(ator)]);
  const total = arquivos.reduce((s, a) => s + a.tamanho, 0);
  const resumo = arquivos.length === 0 ? "Logos, fotos, vídeos e documentos de cada cliente" : `${arquivos.length} arquivo(s) · ${tamanhoLegivel(total)}`;

  return (
    <>
      <PageHeader title="Arquivos" sub={arquivos.length === LIMITE_LISTA ? `Mostrando os ${LIMITE_LISTA} mais recentes` : resumo} />
      <Biblioteca
        arquivos={arquivos}
        clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa }))}
        podeEnviar={pode(ctx.papel, "arquivo", "create") && clientes.length > 0}
        podeExcluir={pode(ctx.papel, "arquivo", "delete")}
        ligado={arquivosConfigurados()}
      />
    </>
  );
}
