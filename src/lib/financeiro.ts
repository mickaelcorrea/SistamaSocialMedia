import { isoDe } from "./utils";

// Regras do financeiro que servem para o servidor e o navegador. Valores sempre em centavos.

export const CATEGORIAS = {
  receita: ["Mensalidade", "Projeto avulso", "Outras receitas"],
  despesa: ["Ferramentas", "Equipe", "Anúncios", "Impostos", "Aluguel e contas", "Outras despesas"],
} as const;
export type Tipo = keyof typeof CATEGORIAS;
export const CATEGORIA_MENSALIDADE = CATEGORIAS.receita[0];

// Usado quando o cliente não tem dia de vencimento no cadastro
export const DIA_PADRAO = 10;

// Aceita "1800", "1.800,00", "R$ 1.800" e também "1800.00", que alguns teclados de celular escrevem
export function lerValor(texto: string) {
  const t = texto.replace(/[^\d.,]/g, "");
  const comoNumero = /^\d+\.\d{1,2}$/.test(t) ? t : t.replace(/\./g, "").replace(",", ".");
  return Number(comoNumero) || 0;
}

export const mesValido = (m: string) => /^20\d{2}-(0[1-9]|1[0-2])$/.test(m);

export function somaMeses(mes: string, n: number) {
  const [a, m] = mes.split("-").map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** Dia 31 vira o último dia nos meses mais curtos */
export function diaNoMes(mes: string, dia: number) {
  const [a, m] = mes.split("-").map(Number);
  return isoDe(a, m, Math.min(dia, new Date(Date.UTC(a, m, 0)).getUTCDate()));
}

export type Situacao = "pago" | "atrasado" | "pendente";
export const situacao = (l: { pagoEm: string | null; vencimento: string }, hoje: string): Situacao =>
  l.pagoEm ? "pago" : l.vencimento < hoje ? "atrasado" : "pendente";

type ParaResumo = { tipo: Tipo; valorCentavos: number; vencimento: string; pagoEm: string | null; permuta?: boolean };

/** Totais em dinheiro. Permutas ficam de fora e são somadas à parte (valor equivalente combinado). */
export function resumir(lista: ParaResumo[], hoje: string) {
  const r = { recebido: 0, aReceber: 0, atrasado: 0, qtdAtrasado: 0, pago: 0, aPagar: 0, resultado: 0, permutaReceita: 0, permutaDespesa: 0, qtdPermuta: 0 };
  for (const l of lista) {
    if (l.permuta) {
      if (l.tipo === "receita") r.permutaReceita += l.valorCentavos;
      else r.permutaDespesa += l.valorCentavos;
      r.qtdPermuta++;
      continue;
    }
    const s = situacao(l, hoje);
    if (l.tipo === "despesa") {
      r.resultado -= l.valorCentavos;
      if (s === "pago") r.pago += l.valorCentavos;
      else r.aPagar += l.valorCentavos;
      continue;
    }
    r.resultado += l.valorCentavos;
    if (s === "pago") r.recebido += l.valorCentavos;
    else if (s === "pendente") r.aReceber += l.valorCentavos;
    else {
      r.atrasado += l.valorCentavos;
      r.qtdAtrasado++;
    }
  }
  return r;
}

export type LancamentoVista = {
  id: string; tipo: Tipo; descricao: string; categoria: string; valorCentavos: number; vencimento: string; pagoEm: string | null;
  clienteId: string | null; clienteNome: string | null; emSerie: boolean; permuta: boolean; permutaDescricao: string;
};
