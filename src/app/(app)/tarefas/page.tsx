import { PageHeader } from "@/components/ui";
import { Tarefas } from "@/components/tarefas";
import { hojeSP } from "@/lib/conteudo-ui";
import { listarClientes } from "@/server/clientes";
import { obterContexto } from "@/server/contexto";
import { listarMembros } from "@/server/membros";
import { listarTarefas } from "@/server/tarefas";

export default async function TarefasPage() {
  const ctx = await obterContexto();
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [tarefas, clientes, membros] = await Promise.all([listarTarefas(ator), listarClientes(ator), listarMembros(ctx.organizacao.id)]);
  const hoje = hojeSP();
  const abertas = tarefas.filter((t) => t.status !== "feito");
  const atrasadas = abertas.filter((t) => t.prazo && t.prazo < hoje).length;

  return (
    <>
      <PageHeader title="Tarefas" sub={`${abertas.length} em aberto · ${atrasadas} atrasada(s)`} />
      <Tarefas
        tarefas={tarefas.map((t) => ({
          id: t.id, titulo: t.titulo, detalhes: t.detalhes, clienteId: t.clienteId, clienteNome: t.clienteNome,
          responsavelId: t.responsavelId, prazo: t.prazo, prioridade: t.prioridade, status: t.status,
        }))}
        clientes={clientes.map((c) => ({ id: c.id, nome: c.empresa }))}
        membros={membros}
        eu={ctx.usuario.id}
        hoje={hoje}
      />
    </>
  );
}
