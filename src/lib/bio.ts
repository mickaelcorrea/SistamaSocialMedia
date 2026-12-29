// Limites do Instagram para o perfil (nome e bio contam caracteres, incluindo quebras de linha)
export const LIMITES_BIO = { nome: 30, categoria: 40, texto: 150, link: 300 } as const;

export type BioVista = { nome: string; categoria: string; texto: string; link: string };

/** "https://www.site.com.br/" vira "site.com.br", como o Instagram mostra */
export const linkCurto = (l: string) => l.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");

export const ROTULO_BIO: Record<string, { label: string; cor: string }> = {
  rascunho: { label: "Rascunho", cor: "zinc" },
  aguardando: { label: "Aguardando o cliente", cor: "amber" },
  aprovado: { label: "Aprovada pelo cliente", cor: "emerald" },
  alteracao: { label: "Cliente pediu alteração", cor: "rose" },
};
