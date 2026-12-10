// Envio de e-mails. Enquanto não há um provedor configurado (Resend, SES, Brevo...),
// as mensagens vão para o log do servidor e ficam guardadas em memória para a tela de convites
// e para os testes. Trocar por um provedor real é mexer só neste arquivo.

export interface Email {
  para: string;
  assunto: string;
  texto: string;
}

const g = globalThis as unknown as { __pautaEmails?: Email[] };
export const caixaDeSaida: Email[] = (g.__pautaEmails ??= []);

export async function enviarEmail(email: Email) {
  caixaDeSaida.push(email);
  if (caixaDeSaida.length > 50) caixaDeSaida.shift();
  console.info(`[e-mail] para ${email.para}: ${email.assunto}\n${email.texto}`);
}
