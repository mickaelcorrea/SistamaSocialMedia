// Monta o endereço que abre a conversa no WhatsApp com a mensagem pronta para editar.

/** Só os números, com o código do Brasil. Vazio quando não dá para usar (o WhatsApp pede o contato). */
export function numeroWhats(texto: string) {
  const internacional = texto.trim().startsWith("+");
  const n = texto.replace(/\D/g, "").replace(/^0+/, "");
  if (internacional) return n.length >= 8 && n.length <= 15 ? n : "";
  if (n.length === 10 || n.length === 11) return `55${n}`;
  if ((n.length === 12 || n.length === 13) && n.startsWith("55")) return n;
  return "";
}

export const enderecoWhats = (telefone: string, mensagem: string) =>
  `https://wa.me/${numeroWhats(telefone)}?text=${encodeURIComponent(mensagem)}`;

export type DadosEnvio = {
  token: string;
  telefone: string;
  cliente: string;
  responsavel: string;
  agencia: string;
  titulo: string;
  /** Quantos conteúdos o cliente vai encontrar ao abrir o link */
  total: number;
};

export function mensagemDeAprovacao(d: Omit<DadosEnvio, "telefone" | "token" | "cliente">, link: string) {
  const nome = d.responsavel.trim().split(/\s+/)[0];
  const ola = nome ? `Olá, ${nome}!` : "Olá!";
  const oque =
    d.total > 1
      ? `Tem ${d.total} conteúdos prontos para você aprovar.`
      : d.titulo
        ? `O conteúdo “${d.titulo}” está pronto para você aprovar.`
        : "Tem conteúdo pronto para você aprovar.";
  return `${ola} Aqui é da equipe ${d.agencia}. ${oque}\n\nÉ só abrir o link, ver e responder por lá:\n${link}`;
}
