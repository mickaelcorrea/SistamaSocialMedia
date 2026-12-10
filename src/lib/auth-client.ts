"use client";

import { createAuthClient } from "better-auth/react";
import { organizationClient } from "better-auth/client/plugins";
import { ac, roles } from "./permissions";

export const authClient = createAuthClient({
  plugins: [organizationClient({ ac, roles })],
});

// Traduz os erros mais comuns do Better Auth para mensagens em português
export function mensagemDeErro(erro: { code?: string; message?: string; status?: number } | null | undefined) {
  if (!erro) return "Algo deu errado. Tente novamente.";
  const mapa: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha incorretos.",
    USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail.",
    PASSWORD_TOO_SHORT: "A senha precisa ter pelo menos 8 caracteres.",
    INVALID_EMAIL: "E-mail inválido.",
    ORGANIZATION_ALREADY_EXISTS: "Já existe uma organização com esse endereço.",
    INVALID_TOKEN: "Link inválido ou expirado. Peça um novo.",
    INVITATION_NOT_FOUND: "Convite não encontrado, expirado ou já usado.",
    YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION: "Este convite foi enviado para outro e-mail.",
    USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION: "Essa pessoa já faz parte da equipe.",
    USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION: "Essa pessoa já tem um convite pendente.",
  };
  if (erro.status === 429) return "Muitas tentativas. Aguarde um pouco e tente de novo.";
  return (erro.code && mapa[erro.code]) || erro.message || "Algo deu errado. Tente novamente.";
}

export function slugDe(nome: string) {
  const base = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "agencia"}-${Math.random().toString(36).slice(2, 6)}`;
}
