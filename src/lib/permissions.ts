import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc, ownerAc } from "better-auth/plugins/organization/access";

// Recursos do sistema e as ações possíveis em cada um.
// Este arquivo roda no servidor e no navegador, então não pode importar nada do banco.
export const statements = {
  ...defaultStatements,
  cliente: ["read", "create", "update", "delete"],
  conteudo: ["read", "create", "update", "delete"],
  // Gerar e revogar links de aprovação para o cliente
  link: ["create", "revoke"],
  tarefa: ["read", "create", "update", "delete"],
  arquivo: ["read", "create", "delete"],
  // Só proprietário e administrador
  financeiro: ["read", "create", "update", "delete"],
  proposta: ["read", "create", "update", "delete"],
  contrato: ["read", "create", "update", "delete"],
  relatorio: ["read", "update"],
  // Usuário e senha das redes do cliente: read = ver a senha, update = cadastrar e alterar
  acesso: ["read", "update"],
} as const;

const TUDO = {
  cliente: ["read", "create", "update", "delete"],
  conteudo: ["read", "create", "update", "delete"],
  link: ["create", "revoke"],
  tarefa: ["read", "create", "update", "delete"],
  arquivo: ["read", "create", "delete"],
  // Só proprietário e administrador
  financeiro: ["read", "create", "update", "delete"],
  proposta: ["read", "create", "update", "delete"],
  contrato: ["read", "create", "update", "delete"],
  relatorio: ["read", "update"],
  acesso: ["read", "update"],
} as const;

export const ac = createAccessControl(statements);

export const owner = ac.newRole({ ...ownerAc.statements, ...TUDO });

export const admin = ac.newRole({ ...adminAc.statements, ...TUDO });

export const editor = ac.newRole({
  cliente: ["read", "create", "update"],
  conteudo: ["read", "create", "update", "delete"],
  link: ["create", "revoke"],
  tarefa: ["read", "create", "update", "delete"],
  arquivo: ["read", "create", "delete"],
  relatorio: ["read", "update"],
  acesso: ["read"],
});

// Designer trabalha nas peças (edita e marca checklist), mas não cria nem apaga
export const designer = ac.newRole({
  cliente: ["read"],
  conteudo: ["read", "update"],
  tarefa: ["read", "create", "update", "delete"],
  arquivo: ["read", "create"],
});

export const atendimento = ac.newRole({
  cliente: ["read", "create", "update"],
  conteudo: ["read", "create", "update"],
  link: ["create", "revoke"],
  tarefa: ["read", "create", "update", "delete"],
  arquivo: ["read", "create", "delete"],
  relatorio: ["read", "update"],
  proposta: ["read", "create", "update"],
  contrato: ["read", "create", "update"],
  acesso: ["read", "update"],
});

export const roles = { owner, admin, editor, designer, atendimento };
export type Papel = keyof typeof roles;

export const PAPEL_LABEL: Record<Papel, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  editor: "Editor",
  designer: "Designer",
  atendimento: "Atendimento",
};

type Recurso = keyof typeof statements;
type Acao<R extends Recurso> = (typeof statements)[R][number];

// Checagem síncrona por papel, usada para esconder botões e validar ações no servidor
export function pode<R extends Recurso>(papel: string | undefined | null, recurso: R, acao: Acao<R>) {
  // Um membro pode ter mais de um papel, separados por vírgula
  return (papel ?? "")
    .split(",")
    .map((p) => p.trim())
    .some((p) => {
      const role = roles[p as Papel];
      if (!role) return false;
      return role.authorize({ [recurso]: [acao] } as never).success;
    });
}
