import { notFound } from "next/navigation";
import { EditorConteudo } from "@/components/conteudos/editor";
import { NovaVisita } from "@/components/nova-visita";
import { obterContexto } from "@/server/contexto";
import { listarClientes } from "@/server/clientes";
import { obterConteudo } from "@/server/conteudos";
import { arquivosConfigurados, paraVista } from "@/server/arquivos";
import { listarMembros } from "@/server/membros";
import { pode } from "@/lib/permissions";

// Recado de quem acabou de criar o conteúdo
const CHEGADA: Record<string, { aviso?: string; erro?: string }> = {
  criado: { aviso: "Conteúdo criado. Quando estiver pronto, clique em “Enviar para aprovação”." },
  enviado: { aviso: "Conteúdo criado e enviado para aprovação. Ele já está em Aprovações." },
  arquivo: { erro: "O conteúdo foi criado, mas os arquivos não subiram. Adicione de novo em Mídia e depois envie para aprovação." },
  envio: { erro: "O conteúdo foi criado, mas não foi enviado para aprovação. Clique em “Enviar para aprovação”." },
};

export default async function ConteudoPage({ params, searchParams }: PageProps<"/conteudos/[id]">) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const ctx = await obterContexto();
  const ator = { organizationId: ctx.organizacao.id, userId: ctx.usuario.id, papel: ctx.papel };
  const [c, clientes, membros] = await Promise.all([obterConteudo(ator, id), listarClientes(ator), listarMembros(ctx.organizacao.id)]);
  if (!c) notFound();
  const midias = await paraVista(c.midias);
  const versoes = await Promise.all(
    c.versoes.map(async ({ dados: { midias: antigas, ...dados }, ...v }) => ({ ...v, dados, quando: v.quando.toISOString(), midias: await paraVista(antigas) })),
  );

  return (
    <NovaVisita>
      <EditorConteudo
        key={c.id}
        chegada={typeof aviso === "string" ? CHEGADA[aviso] : undefined}
        inicial={{
          id: c.id,
          clienteId: c.clienteId,
          titulo: c.titulo,
          formato: c.formato,
          canal: c.canal,
          data: c.data ?? "",
          hora: c.hora ?? "",
          pilar: c.pilar,
          funil: c.funil,
          legenda: c.legenda,
          hashtags: c.hashtags,
          cta: c.cta,
          responsavelId: c.responsavelId ?? "",
          status: c.status,
          versao: c.versao,
          versaoEnviada: c.versaoEnviada,
          checklist: c.checklist,
          midias,
        }}
        historico={{
          versoes,
          comentarios: c.comentarios.map((m) => ({ id: m.id, autorNome: m.autorNome, texto: m.texto, interno: m.interno, versao: m.versao, quando: m.createdAt.toISOString() })),
          decisoes: c.decisoes.map((d) => ({ id: d.id, decisao: d.decisao, nome: d.nome, origem: d.origem, versao: d.versao, comentario: d.comentario, quando: d.createdAt.toISOString() })),
        }}
        opcoes={{
          clientes: clientes.map((x) => ({ id: x.id, nome: x.empresa, cor: x.cor, pilares: x.briefing.pilares })),
          membros,
          podeEditar: pode(ctx.papel, "conteudo", "update"),
          podeExcluir: pode(ctx.papel, "conteudo", "delete"),
          podeAnexar: arquivosConfigurados(),
        }}
      />
    </NovaVisita>
  );
}
