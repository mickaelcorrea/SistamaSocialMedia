// Regras das propostas que servem para o servidor e o navegador. Valores em centavos.

export type ItemProposta = { nome: string; precoCentavos: number; qtd: number; mensal: boolean };
export const STATUS_PROPOSTA = ["rascunho", "enviada", "aprovada", "recusada"] as const;
export type StatusProposta = (typeof STATUS_PROPOSTA)[number];

export function totais(itens: ItemProposta[]) {
  const soma = (mensal: boolean) => itens.filter((i) => i.mensal === mensal).reduce((s, i) => s + i.precoCentavos * i.qtd, 0);
  return { mensal: soma(true), unico: soma(false) };
}

export function rotulo(p: { status: StatusProposta; validade: string }, hoje: string) {
  if (p.status === "enviada" && p.validade < hoje) return { label: "Vencida", cor: "amber" };
  return {
    rascunho: { label: "Rascunho", cor: "zinc" },
    enviada: { label: "Enviada", cor: "sky" },
    aprovada: { label: "Aprovada", cor: "emerald" },
    recusada: { label: "Recusada", cor: "rose" },
  }[p.status];
}

export type DocumentoProposta = {
  agencia: string; empresa: string; contato: string; titulo: string; descricao: string; condicoes: string;
  validade: string; itens: ItemProposta[];
};

export type EnvioProposta = { token: string; telefone: string; empresa: string; contato: string; agencia: string; titulo: string };

export function mensagemDeProposta(d: Omit<EnvioProposta, "token" | "telefone" | "empresa">, link: string) {
  const nome = d.contato.trim().split(/\s+/)[0];
  return `${nome ? `Olá, ${nome}!` : "Olá!"} Aqui é da equipe ${d.agencia}. A proposta “${d.titulo}” está pronta.\n\nÉ só abrir o link para ver os valores e responder por lá:\n${link}`;
}
