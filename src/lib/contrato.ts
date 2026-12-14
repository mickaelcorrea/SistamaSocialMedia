import { brlCentavos, dataLonga, diffDias } from "./utils";

// Regras dos contratos que servem para o servidor e o navegador. Valores em centavos.

export const STATUS_CONTRATO = ["rascunho", "enviado", "assinado", "encerrado"] as const;
export type StatusContrato = (typeof STATUS_CONTRATO)[number];

/** Quantos dias antes do fim o sistema começa a avisar */
export const AVISO_DIAS = 30;

/** Dias até o fim de um contrato em vigor, só quando já é hora de avisar (negativo = já passou) */
export function diasParaAvisar(c: { status: StatusContrato; fim: string | null }, hoje: string) {
  if (c.status !== "assinado" || !c.fim) return null;
  const dias = diffDias(c.fim, hoje);
  return dias <= AVISO_DIAS ? dias : null;
}

export const textoDoPrazo = (dias: number) =>
  dias < 0 ? `Terminou há ${-dias} ${dias === -1 ? "dia" : "dias"}` : dias === 0 ? "Termina hoje" : `Termina em ${dias} ${dias === 1 ? "dia" : "dias"}`;

export const ROTULO: Record<StatusContrato, { label: string; cor: string }> = {
  rascunho: { label: "Rascunho", cor: "zinc" },
  enviado: { label: "Esperando aceite", cor: "sky" },
  assinado: { label: "Em vigor", cor: "emerald" },
  encerrado: { label: "Encerrado", cor: "zinc" },
};

export const PREENCHER = "[PREENCHER";

export type DadosModelo = {
  agencia: string; documentoAgencia?: string; empresa: string; responsavel: string; servicos: string[]; valorCentavos: number; dia: number | null; inicio: string; fim: string;
};

export function modeloDeContrato(d: DadosModelo) {
  const servicos = d.servicos.length ? d.servicos.map((s) => `- ${s}`).join("\n") : "- [PREENCHER: serviços contratados]";
  return `1. PARTES
Contratada: ${d.agencia}, CNPJ ou CPF ${d.documentoAgencia || "[PREENCHER: documento da agência]"}.
Contratante: ${d.empresa || "[PREENCHER: nome do cliente]"}, CNPJ ou CPF [PREENCHER: documento do cliente]${d.responsavel ? `, representado por ${d.responsavel}` : ""}.

2. SERVIÇOS
A contratada prestará ao contratante os seguintes serviços:
${servicos}

3. PRAZO
Este contrato começa em ${d.inicio ? dataLonga(d.inicio) : "[PREENCHER: data de início]"} e ${d.fim ? `termina em ${dataLonga(d.fim)}. A renovação depende de novo acordo entre as partes.` : "vale por prazo indeterminado."}

4. VALOR E PAGAMENTO
O contratante pagará ${d.valorCentavos ? brlCentavos(d.valorCentavos) : "[PREENCHER: valor]"} por mês, com vencimento todo dia ${d.dia ?? "[PREENCHER: dia]"}.

5. APROVAÇÃO DOS CONTEÚDOS
Os conteúdos serão enviados para aprovação do contratante antes da publicação. O contratante fornecerá as informações, imagens e acessos necessários ao trabalho.

6. ENCERRAMENTO
Qualquer das partes pode encerrar este contrato avisando a outra por escrito com 30 dias de antecedência. Os serviços prestados até o encerramento serão pagos.

7. CONFIDENCIALIDADE
As partes manterão em sigilo as senhas, os dados e as informações a que tiverem acesso por causa deste contrato.`;
}

export type EnvioContrato = { token: string; telefone: string; empresa: string; contato: string; agencia: string; titulo: string };

export function mensagemDeContrato(d: Pick<EnvioContrato, "contato" | "agencia" | "titulo">, link: string) {
  const nome = d.contato.trim().split(/\s+/)[0];
  return `${nome ? `Olá, ${nome}!` : "Olá!"} Aqui é da equipe ${d.agencia}. O contrato “${d.titulo}” está pronto.\n\nÉ só abrir o link, ler e registrar o aceite por lá:\n${link}`;
}

/** Confere os dígitos de CPF ou CNPJ. Devolve o documento formatado, ou null. */
export function documentoValido(texto: string) {
  const n = texto.replace(/\D/g, "");
  if (/^(\d)\1+$/.test(n)) return null;
  const digito = (base: string, pesos: number[]) => {
    const r = [...base].reduce((s, d, i) => s + Number(d) * pesos[i], 0) % 11;
    return r < 2 ? 0 : 11 - r;
  };
  if (n.length === 11) {
    const a = digito(n.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]);
    const b = digito(n.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
    return n.endsWith(`${a}${b}`) ? n.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : null;
  }
  if (n.length === 14) {
    const p = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const a = digito(n.slice(0, 12), p);
    const b = digito(n.slice(0, 13), [6, ...p]);
    return n.endsWith(`${a}${b}`) ? n.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5") : null;
  }
  return null;
}
