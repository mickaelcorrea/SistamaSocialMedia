// Envio de e-mails pelo Resend (https://resend.com), ligado quando RESEND_API_KEY existe.
// Sem provedor configurado, no computador a mensagem aparece no terminal. No ar ela não é
// enviada nem escrita no log, porque pode conter link de redefinição de senha.

export interface Email {
  para: string;
  assunto: string;
  texto: string;
}

export const emailConfigurado = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_REMETENTE);

export async function enviarEmail(email: Email) {
  if (emailConfigurado()) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_REMETENTE, to: [email.para], subject: email.assunto, text: email.texto }),
    });
    if (!r.ok) console.error(`[e-mail] o provedor recusou o envio (${r.status})`);
    return;
  }
  if (process.env.NODE_ENV === "production") {
    console.warn("[e-mail] nenhum provedor configurado, mensagem não enviada");
    return;
  }
  console.info(`[e-mail] para ${email.para}: ${email.assunto}\n${email.texto}`);
}
