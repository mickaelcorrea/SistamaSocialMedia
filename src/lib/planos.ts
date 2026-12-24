import { diaNoMes, somaMeses } from "./financeiro";
import { diffDias } from "./utils";

// Planos do Pauta. Os preços daqui aparecem na página inicial e preenchem o painel do dono.
export const IDS_PLANO = ["starter", "pro", "agencia"] as const;
export type IdPlano = (typeof IDS_PLANO)[number];
export const CICLOS = ["mensal", "anual"] as const;
export type Ciclo = (typeof CICLOS)[number];

export const PLANOS: { id: IdPlano; nome: string; mensal: number; anual: number; clientes: number; colaboradores: number; armazenamentoGb: number; creditosIA: number }[] = [
  { id: "starter", nome: "Starter", mensal: 59, anual: 590, clientes: 5, colaboradores: 1, armazenamentoGb: 10, creditosIA: 300 },
  { id: "pro", nome: "Pro", mensal: 149, anual: 1490, clientes: 25, colaboradores: 5, armazenamentoGb: 50, creditosIA: 2000 },
  { id: "agencia", nome: "Agência", mensal: 349, anual: 3490, clientes: 100, colaboradores: 20, armazenamentoGb: 250, creditosIA: 10000 },
];
export const nomeDoPlano = (id: IdPlano) => PLANOS.find((p) => p.id === id)!.nome;

export const DIAS_DE_TESTE = 14;
const AVISO_DIAS = 5;

export type AssinaturaVista = { plano: IdPlano; ciclo: Ciclo; valorCentavos: number; pagoAte: string | null; cancelada: boolean };
export type SituacaoPlano = { id: "teste" | "teste_fim" | "cancelado" | "cortesia" | "aguardando" | "vencido" | "vencendo" | "em_dia"; label: string; cor: string };

/** `desde` é o dia do cadastro da agência, usado só enquanto ela está em teste */
export function situacaoDoPlano(a: AssinaturaVista | null, desde: string, hoje: string): SituacaoPlano {
  if (!a) {
    const restam = DIAS_DE_TESTE - diffDias(hoje, desde);
    return restam > 0
      ? { id: "teste", label: `Em teste, ${restam === 1 ? "falta 1 dia" : `faltam ${restam} dias`}`, cor: "sky" }
      : { id: "teste_fim", label: "Teste terminado", cor: "amber" };
  }
  if (a.cancelada) return { id: "cancelado", label: "Cancelado", cor: "zinc" };
  if (a.valorCentavos === 0) return { id: "cortesia", label: "Cortesia", cor: "indigo" };
  if (!a.pagoAte) return { id: "aguardando", label: "Aguardando pagamento", cor: "amber" };
  if (a.pagoAte < hoje) return { id: "vencido", label: "Vencido", cor: "rose" };
  return diffDias(a.pagoAte, hoje) <= AVISO_DIAS ? { id: "vencendo", label: "Vence em breve", cor: "amber" } : { id: "em_dia", label: "Em dia", cor: "emerald" };
}

/**
 * Até quando fica pago depois de mais um pagamento. Continua do vencimento anterior,
 * mas quem ficou parado por um ciclo inteiro recomeça de hoje.
 */
export function proximoVencimento(pagoAte: string | null, ciclo: Ciclo, hoje: string) {
  const mais = (de: string) => diaNoMes(somaMeses(de.slice(0, 7), ciclo === "anual" ? 12 : 1), Number(de.slice(8)));
  const seguinte = pagoAte ? mais(pagoAte) : null;
  return seguinte && seguinte > hoje ? seguinte : mais(hoje);
}

/** Quanto a assinatura rende por mês, em centavos */
export const valorMensal = (a: AssinaturaVista) => (a.ciclo === "anual" ? Math.round(a.valorCentavos / 12) : a.valorCentavos);
