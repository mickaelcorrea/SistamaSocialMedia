import { notFound } from "next/navigation";
import { ConteudoEditor } from "@/components/conteudo-editor";
import { conteudos, getConteudo } from "@/lib/mock";

export function generateStaticParams() {
  return conteudos.map((c) => ({ id: c.id }));
}

export default async function ConteudoPage({ params }: PageProps<"/conteudos/[id]">) {
  const { id } = await params;
  const c = getConteudo(id);
  if (!c) notFound();
  return <ConteudoEditor inicial={c} />;
}
