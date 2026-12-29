import { MESES_LONGOS } from "./utils";

// Regras dos relatórios que servem para o servidor e o navegador.

export const NUMEROS = [
  { id: "seguidores", label: "Seguidores", dica: "Total no fim do mês" },
  { id: "alcance", label: "Alcance", dica: "Contas alcançadas no mês" },
  { id: "interacoes", label: "Interações", dica: "Curtidas, comentários, compartilhamentos e salvos" },
  { id: "visitasPerfil", label: "Visitas ao perfil", dica: "No mês" },
  { id: "cliquesLink", label: "Cliques no link", dica: "No mês" },
  { id: "visualizadores", label: "Visualizadores", dica: "Contas que viram seus conteúdos no mês" },
  { id: "visualizacoesSeguidores", label: "Visualizações de seguidores", dica: "Quantas visualizações vieram de quem já segue" },
  { id: "visualizacoesNaoSeguidores", label: "Visualizações de não seguidores", dica: "Quantas vieram de quem ainda não segue" },
] as const;
export type Numero = (typeof NUMEROS)[number]["id"];
// null = não informado: não aparece no relatório
export type Numeros = Record<Numero, number | null>;

export const nomeDoMes = (mes: string) => `${MESES_LONGOS[Number(mes.slice(5)) - 1]} de ${mes.slice(0, 4)}`;

/** Aceita "12.450" e "12450"; vazio vira null e texto sem número também */
export function lerNumero(texto: string) {
  const n = texto.replace(/\D/g, "");
  return n ? Number(n) : null;
}

/** Variação em %, ou null quando não dá para comparar */
export function variacao(atual: number | null, anterior: number | null) {
  if (atual === null || !anterior) return null;
  return Math.round(((atual - anterior) / anterior) * 1000) / 10;
}

export const numerosVazios = () => Object.fromEntries(NUMEROS.map(({ id }) => [id, null])) as Numeros;

/** Divisão das visualizações entre seguidores e não seguidores, em %; null sem os dois números */
export function divisaoVisualizacoes(n: Numeros) {
  const s = n.visualizacoesSeguidores, ns = n.visualizacoesNaoSeguidores;
  if (s === null || ns === null || s + ns === 0) return null;
  const pct = Math.round((s / (s + ns)) * 1000) / 10;
  return { total: s + ns, seguidores: pct, naoSeguidores: Math.round((100 - pct) * 10) / 10 };
}

/** Interações sobre o alcance, em % */
export const engajamento = (n: Numeros) => (n.interacoes !== null && n.alcance ? Math.round((n.interacoes / n.alcance) * 1000) / 10 : null);

export type Relatorio = {
  agencia: string; empresa: string; mes: string; atual: Numeros; anterior: Numeros | null;
  historico: { mes: string; seguidores: number }[];
  publicados: { titulo: string; formato: string; canal: string; data: string }[];
  analise: string;
};

export type EnvioRelatorio = { token: string; telefone: string; empresa: string; contato: string; agencia: string; mes: string };

export function mensagemDeRelatorio(d: Pick<EnvioRelatorio, "contato" | "agencia" | "mes">, link: string) {
  const nome = d.contato.trim().split(/\s+/)[0];
  return `${nome ? `Olá, ${nome}!` : "Olá!"} Aqui é da equipe ${d.agencia}. O relatório de ${nomeDoMes(d.mes)} está pronto.\n\nÉ só abrir o link para ver os resultados:\n${link}`;
}
