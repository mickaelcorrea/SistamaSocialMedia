import { diaDaSemana, isoDe, somaDias } from "@/lib/utils";

export type VistaCal = "mes" | "semana" | "lista";

/** Lê vista, mês e semana do endereço e devolve o intervalo de datas que a tela mostra */
export function periodoDoCalendario(s: (k: string) => string, hoje: string) {
  const vista: VistaCal = (["mes", "semana", "lista"] as const).includes(s("vista") as VistaCal) ? (s("vista") as VistaCal) : "mes";
  const mes = /^\d{4}-\d{2}$/.test(s("mes")) ? s("mes") : hoje.slice(0, 7);
  const semana = /^\d{4}-\d{2}-\d{2}$/.test(s("semana")) ? s("semana") : somaDias(hoje, -diaDaSemana(hoje));
  let de: string, ate: string;
  if (vista === "semana") {
    de = semana;
    ate = somaDias(semana, 6);
  } else {
    const [a, m] = mes.split("-").map(Number);
    const primeiro = isoDe(a, m, 1);
    de = vista === "mes" ? somaDias(primeiro, -diaDaSemana(primeiro)) : primeiro;
    ate = vista === "mes" ? somaDias(de, 41) : isoDe(m === 12 ? a + 1 : a, m === 12 ? 1 : m + 1, 1);
    if (vista === "lista") ate = somaDias(ate, -1);
  }
  return { vista, mes, semana, de, ate };
}
