import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { ac, PAPEL_LABEL, roles, type Papel } from "./permissions";
import { emailDeDono } from "@/server/dono";
import { enviarEmail } from "@/server/email";

// Na Vercel o endereço vem da própria plataforma; BETTER_AUTH_URL só é preciso para domínio próprio
const https = (host?: string) => (host ? `https://${host}` : undefined);
const urlBase =
  process.env.BETTER_AUTH_URL || https(process.env.VERCEL_PROJECT_PRODUCTION_URL) || "http://localhost:3000";
const outrosEnderecos = [https(process.env.VERCEL_URL), https(process.env.VERCEL_BRANCH_URL)].filter((u) => u !== undefined);

export const auth = betterAuth({
  appName: "Pauta",
  baseURL: urlBase,
  trustedOrigins: outrosEnderecos,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  advanced: {
    database: { generateId: "uuid" },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hora
    revokeSessionsOnPasswordReset: true, // quem estava conectado com a senha antiga sai
    sendResetPassword: async ({ user, url }) => {
      await enviarEmail({
        para: user.email,
        assunto: "Redefinir sua senha no Pauta",
        texto: `Olá, ${user.name}! Recebemos um pedido para criar uma nova senha no Pauta.`,
        botao: { rotulo: "Criar nova senha", url },
        rodape: "O link vale por 1 hora. Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.",
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 dias
    updateAge: 60 * 60 * 24, // renova uma vez por dia de uso
  },
  databaseHooks: {
    user: {
      create: {
        // O e-mail do dono do sistema só ganha conta em /dono, com o código secreto
        before: async (novo) => {
          if (emailDeDono(novo.email)) throw new APIError("FORBIDDEN", { message: "Não foi possível criar uma conta com este e-mail." });
        },
      },
    },
    session: {
      create: {
        // Ao entrar, já abre na primeira organização da pessoa
        before: async (session) => {
          const [m] = await db
            .select({ organizationId: schema.member.organizationId })
            .from(schema.member)
            .where(eq(schema.member.userId, session.userId))
            .orderBy(asc(schema.member.createdAt))
            .limit(1);
          return { data: { ...session, activeOrganizationId: m?.organizationId ?? null } };
        },
      },
    },
  },
  plugins: [
    organization({
      ac,
      roles,
      creatorRole: "owner",
      invitationExpiresIn: 60 * 60 * 24 * 7, // 7 dias
      sendInvitationEmail: async ({ id, email, inviter, organization: org, role }) => {
        await enviarEmail({
          para: email,
          assunto: `${inviter.user.name} convidou você para ${org.name} no Pauta`,
          texto: `${inviter.user.name} convidou você para a equipe de ${org.name} como ${PAPEL_LABEL[role as Papel] ?? role}.`,
          botao: { rotulo: "Aceitar convite", url: `${urlBase}/convite/${id}` },
          rodape: "O convite vale por 7 dias.",
        });
      },
    }),
    nextCookies(), // precisa ser o último: grava cookies quando chamado em Server Actions
  ],
});

export type Sessao = typeof auth.$Infer.Session;

// Usado pelo seed e pelos testes para checar se alguém já é membro
export async function membroDe(userId: string, organizationId: string) {
  const [m] = await db
    .select()
    .from(schema.member)
    .where(and(eq(schema.member.userId, userId), eq(schema.member.organizationId, organizationId)))
    .limit(1);
  return m ?? null;
}
