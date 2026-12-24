// Envio de e-mails pelo Resend (https://resend.com), ligado quando RESEND_API_KEY existe.
// Sem provedor configurado, no computador a mensagem aparece no terminal. No ar ela não é
// enviada nem escrita no log, porque pode conter link de redefinição de senha.

export interface Email {
  para: string;
  assunto: string;
  texto: string;
  botao: { rotulo: string; url: string };
  rodape: string;
}

export const emailConfigurado = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_REMETENTE);

// Nome de pessoa e de agência é digitado por quem se cadastra: nunca pode virar HTML no e-mail
const escapar = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const textoDoEmail = (e: Email) => `${e.texto}\n\n${e.botao.rotulo}: ${e.botao.url}\n\n${e.rodape}`;

export function htmlDoEmail(e: Email) {
  const url = escapar(e.botao.url);
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;padding:24px;background:#F3ECE2;font-family:Arial,Helvetica,sans-serif;color:#2e0f14">
<div style="max-width:480px;margin:0 auto;padding:32px;background:#fffdfa;border-radius:12px">
<p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#531B24">Pauta</p>
<p style="margin:0 0 24px;font-size:16px;line-height:1.5">${escapar(e.texto)}</p>
<p style="margin:0 0 24px"><a href="${url}" style="display:inline-block;padding:12px 20px;background:#531B24;color:#F3ECE2;border-radius:8px;text-decoration:none;font-weight:bold">${escapar(e.botao.rotulo)}</a></p>
<p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#6b5d55">${escapar(e.rodape)}</p>
<p style="margin:0;font-size:12px;line-height:1.5;color:#6b5d55;word-break:break-all">Se o botão não abrir, copie este endereço: ${url}</p>
</div></body></html>`;
}

/** Nunca lança erro: a tela responde igual com ou sem envio, para não revelar quem tem conta */
export async function enviarEmail(email: Email) {
  if (emailConfigurado()) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.EMAIL_REMETENTE, to: [email.para], subject: email.assunto,
          text: textoDoEmail(email), html: htmlDoEmail(email),
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!r.ok) console.error(`[e-mail] o provedor recusou o envio (${r.status})`);
    } catch {
      console.error("[e-mail] sem resposta do provedor, mensagem não enviada");
    }
    return;
  }
  if (process.env.NODE_ENV === "production") {
    console.warn("[e-mail] nenhum provedor configurado, mensagem não enviada");
    return;
  }
  console.info(`[e-mail] para ${email.para}: ${email.assunto}\n${textoDoEmail(email)}`);
}
