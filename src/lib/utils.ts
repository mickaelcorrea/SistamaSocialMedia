import { STATUS, type StatusConteudo, type Canal } from "./mock";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

// Valor guardado em centavos: mostra os centavos só quando existem (R$ 1.400 ou R$ 1.400,50)
export const brlCentavos = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: centavos % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const MESES_LONGOS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
export const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// Datas em "AAAA-MM-DD", tratadas sem fuso para não deslocar o dia
export function parseData(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return { a, m, d };
}

export function dataCurta(iso: string) {
  const { m, d } = parseData(iso);
  return `${String(d).padStart(2, "0")} ${MESES[m - 1]}`;
}

export function dataLonga(iso: string) {
  const { a, m, d } = parseData(iso);
  return `${d} de ${MESES_LONGOS[m - 1]} de ${a}`;
}

export function diffDias(a: string, b: string) {
  const pa = parseData(a);
  const pb = parseData(b);
  return Math.round((Date.UTC(pa.a, pa.m - 1, pa.d) - Date.UTC(pb.a, pb.m - 1, pb.d)) / 86400000);
}

export function isoDe(a: number, m: number, d: number) {
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function somaDias(iso: string, n: number) {
  const { a, m, d } = parseData(iso);
  const dt = new Date(Date.UTC(a, m - 1, d + n));
  return isoDe(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diaDaSemana(iso: string) {
  const { a, m, d } = parseData(iso);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

export const statusInfo = (s: StatusConteudo) => STATUS.find((x) => x.id === s)!;

// Classes completas escritas por extenso para o Tailwind encontrar
export const COR_BADGE: Record<string, string> = {
  zinc: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  sky: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  indigo: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
  violet: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  rose: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
  emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  teal: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
  green: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  red: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  brand: "bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200",
};

export const COR_PONTO: Record<string, string> = {
  zinc: "bg-zinc-400",
  sky: "bg-sky-500",
  indigo: "bg-indigo-500",
  violet: "bg-violet-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  emerald: "bg-emerald-500",
  teal: "bg-teal-500",
  green: "bg-green-500",
};

export const CANAL_LABEL: Record<Canal, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
};

export function espaco(bytes: number) {
  const mb = bytes / 1024 ** 2;
  return mb >= 1024 ? `${(mb / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB` : `${mb.toLocaleString("pt-BR", { maximumFractionDigits: mb < 10 ? 1 : 0 })} MB`;
}
