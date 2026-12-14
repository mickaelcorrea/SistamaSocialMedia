// Constantes de tela dos conteúdos. Servem para servidor e navegador.
import type { StatusConteudo } from "@/db/schema";

export const STATUS_INFO: { id: StatusConteudo; label: string; cor: string }[] = [
  { id: "ideia", label: "Ideia", cor: "zinc" },
  { id: "planejamento", label: "Planejamento", cor: "sky" },
  { id: "producao", label: "Produção", cor: "indigo" },
  { id: "revisao", label: "Revisão interna", cor: "violet" },
  { id: "aguardando", label: "Aguardando aprovação", cor: "amber" },
  { id: "alteracao", label: "Alteração solicitada", cor: "rose" },
  { id: "aprovado", label: "Aprovado", cor: "emerald" },
  { id: "agendado", label: "Agendado", cor: "teal" },
  { id: "publicado", label: "Publicado", cor: "green" },
];

export const infoStatus = (s: string) => STATUS_INFO.find((x) => x.id === s) ?? STATUS_INFO[0];

export const NOME_CANAL: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  youtube: "YouTube",
};

/** Data de hoje no fuso de Brasília, no formato AAAA-MM-DD */
export function hojeSP(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

// Formato enxuto que vai para as telas de lista, kanban e calendário
export type ItemConteudo = {
  id: string;
  titulo: string;
  formato: string;
  canal: string;
  data: string | null;
  hora: string | null;
  status: StatusConteudo;
  versao: number;
  clienteId: string;
  clienteNome: string;
  clienteCor: string;
  checklistFeitos: number;
  checklistTotal: number;
};

export function paraItem(c: {
  id: string; titulo: string; formato: string; canal: string; data: string | null; hora: string | null;
  status: StatusConteudo; versao: number; clienteId: string; clienteNome: string; clienteCor: string;
  checklist: { feito: boolean }[];
}): ItemConteudo {
  return {
    id: c.id, titulo: c.titulo, formato: c.formato, canal: c.canal, data: c.data, hora: c.hora, status: c.status,
    versao: c.versao, clienteId: c.clienteId, clienteNome: c.clienteNome, clienteCor: c.clienteCor,
    checklistFeitos: c.checklist.filter((x) => x.feito).length, checklistTotal: c.checklist.length,
  };
}
