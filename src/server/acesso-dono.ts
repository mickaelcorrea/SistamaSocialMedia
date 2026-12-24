import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema";
import { auth } from "@/lib/auth";
import { ErroRegra } from "./conteudos";
import { emailDeDono } from "./dono";

const MIN_CODIGO = 12;
const MAX_ERROS = 10;
const JANELA_MS = 15 * 60 * 1000;
const TENTATIVA = "dono-tentativa";

const codigoConfigurado = () => {
  const c = process.env.DONO_CODIGO?.trim() ?? "";
  return c.length >= MIN_CODIGO ? c : null;
};
export const acessoDoDonoLigado = () => codigoConfigurado() !== null;

const resumo = (t: string) => createHash("sha256").update(t).digest();

const acessoSchema = z.object({
  nome: z.string().trim().min(2, "Escreva o seu nome").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Confira o e-mail")),
  senha: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres").max(128, "Use uma senha menor"),
  codigo: z.string().trim(),
});
export type AcessoEntrada = z.input<typeof acessoSchema>;

/**
 * Cria a conta do dono do sistema, sem agência, ou troca a senha dela. O código secreto fica
 * só na Vercel e prova quem é o dono. Se alguém já tinha uma conta com esse e-mail, ela
 * passa para o dono: senha nova e todas as sessões encerradas.
 */
export async function criarAcessoDoDono(entrada: AcessoEntrada) {
  const secreto = codigoConfigurado();
  if (!secreto) throw new ErroRegra("Esta página está desligada.");
  const d = acessoSchema.parse(entrada);
  const hash = await (await auth.$context).password.hash(d.senha);

  const resultado = await db.transaction(async (tx) => {
    // Um pedido por vez, para tentativas simultâneas não passarem do limite
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${TENTATIVA}))`);
    const erros = await tx.$count(verification, and(eq(verification.identifier, TENTATIVA), gt(verification.expiresAt, new Date())));
    if (erros >= MAX_ERROS) return "limite" as const;
    if (!timingSafeEqual(resumo(d.codigo), resumo(secreto)) || !emailDeDono(d.email)) {
      await tx.insert(verification).values({ identifier: TENTATIVA, value: "", expiresAt: new Date(Date.now() + JANELA_MS) });
      return "errado" as const;
    }

    const [u] = await tx
      .insert(user)
      .values({ name: d.nome, email: d.email, emailVerified: true })
      .onConflictDoUpdate({ target: user.email, set: { name: d.nome, emailVerified: true, updatedAt: new Date() } })
      .returning({ id: user.id });
    await tx.delete(account).where(eq(account.userId, u.id));
    await tx.insert(account).values({ userId: u.id, accountId: u.id, providerId: "credential", password: hash });
    await tx.delete(session).where(eq(session.userId, u.id));
    return "ok" as const;
  });

  if (resultado === "limite") throw new ErroRegra("Muitas tentativas. Espere 15 minutos e tente de novo.");
  if (resultado === "errado") throw new ErroRegra("O e-mail ou o código não conferem com os que estão na Vercel.");
}
