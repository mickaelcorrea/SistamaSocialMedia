# Pauta: SaaS de gestão para Social Media

Sistema para profissionais e agências de Social Media: clientes, calendário editorial, produção, aprovação pelo cliente, relatórios e financeiro.

> "Pauta" é um nome provisório.

## Situação atual

| Parte | Situação |
| --- | --- |
| Login, cadastro, recuperação de senha | **Funcionando** com banco |
| Organizações (multi-tenant), papéis e convites | **Funcionando** com banco |
| Clientes (cadastro, briefing, contrato, busca, acessos das redes com senha criptografada) | **Funcionando** com banco |
| Conteúdos (kanban, editor, checklist, comentários internos, versões) | **Funcionando** com banco |
| Calendário (geral e um por cliente; mês, semana, lista, filtros, arrastar para reagendar) | **Funcionando** com banco |
| Aprovações (links seguros, página pública do cliente, histórico com filtros, aprovação da bio do Instagram com prévia) | **Funcionando** com banco |
| Dashboard | **Funcionando** com banco |
| Tarefas, arquivos, financeiro (com permuta), propostas, contratos, relatórios (com visualizações de seguidores e não seguidores) e configurações | **Funcionando** com banco |
| Painel do dono (`/admin`): agências, planos e pagamentos marcados à mão | **Funcionando** com banco |
| IA | Protótipo com dados de exemplo |

O protótipo navegável original fica em https://mickaelcorrea.github.io/SistamaSocialMedia/ e o código dele está na branch `prototipo`. Para republicá-lo: aba Actions → "Publicar protótipo no GitHub Pages" → Run workflow. Em Settings → Pages, a origem precisa estar como **GitHub Actions**.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4
- PostgreSQL com Drizzle ORM (local, Neon, Supabase ou qualquer Postgres)
- Better Auth: e-mail e senha, sessões, organizações, papéis e convites
- Vitest para os testes de isolamento e permissões
- Hospedagem planejada: Vercel + Neon; arquivos no Cloudflare R2

## Como rodar no seu computador

Pré-requisitos: Node 22+ e um PostgreSQL 16 (instalado ou via Docker).

```bash
# 1. Banco com Docker (ou use um Postgres que você já tenha)
docker run -d --name pauta-db -e POSTGRES_USER=pauta -e POSTGRES_PASSWORD=pauta -e POSTGRES_DB=pauta -p 5432:5432 postgres:16
docker exec pauta-db createdb -U pauta pauta_test

# 2. Configuração
cp .env.example .env.local   # preencha BETTER_AUTH_SECRET (openssl rand -base64 32)

# 3. Instalar, criar as tabelas e carregar os dados de demonstração
npm install
npm run db:migrate
npm run db:seed

# 4. Rodar
npm run dev
```

Abra http://localhost:3000 e entre com **mariana@studiolumen.com.br** / **demonstracao**.
Para ver o isolamento entre agências, entre com **rafael@agenciamare.com.br** / **demonstracao**: ele só enxerga os clientes da Agência Maré.

O `db:seed` também cria conteúdos de exemplo e imprime um link de aprovação do Café Aurora (`/aprovar/...`) para você testar como cliente.

Enquanto não há um serviço de e-mail configurado, os e-mails (convite, redefinir senha) aparecem no terminal do `npm run dev`. Na tela **Equipe**, o link do convite também aparece para copiar.

## Publicação (Vercel + Neon)

- `PUBLICAR.bat` roda os testes e publica com `vercel deploy --prod`. O build (`scripts/vercel-build.mjs`) aplica as migrations no banco de produção antes de compilar.
- Variáveis na Vercel (ambiente Production): `DATABASE_URL` (Neon, URL com pooler), `BETTER_AUTH_SECRET` e, opcional, `CREDENCIAIS_KEY` (chave das senhas das redes dos clientes; sem ela o sistema deriva uma do `BETTER_AUTH_SECRET`, então não troque o `BETTER_AUTH_SECRET` depois de guardar senhas. Se criar a `CREDENCIAIS_KEY` mais tarde, as senhas antigas continuam abrindo). `BETTER_AUTH_URL` só com domínio próprio.
- E-mails (Resend): defina `RESEND_API_KEY` e `EMAIL_REMETENTE`. Sem eles, convites funcionam pelo link copiado na tela Equipe e a recuperação de senha fica desligada.
- Painel do dono (`/admin`): defina `DONO_EMAILS` e `DONO_CODIGO` (12 letras ou mais) e crie o acesso em `/dono`, com o código. Não precisa de agência. O cadastro comum recusa os e-mails do dono, e uma conta só vira dono depois do código. Pode apagar `DONO_CODIGO` depois de usar. O painel usa o papel `pauta_painel`, que só lê contagens e tamanhos (`drizzle/0016_painel_dono.sql`).
- Arquivos (Cloudflare R2): `Ferramentas/Configurar/Arquivos (Cloudflare R2).bat` cria o bucket `pauta-arquivos`, ajusta o CORS, testa e grava as chaves `R2_*`. O bucket é privado; envio e leitura usam endereços assinados que vencem. Sem as chaves, os anexos ficam desligados.
- O banco de desenvolvimento (`pauta_dev`) e o de testes (`pauta_test`) são separados do de produção. Nunca rode `db:seed` em produção: ele cria contas com senha conhecida.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sistema em modo de desenvolvimento |
| `npm test` | Testes de isolamento entre organizações e de permissões (usa `TEST_DATABASE_URL`) |
| `npm run db:generate` | Gera migration a partir de mudanças em `src/db/schema.ts` |
| `npm run db:migrate` | Aplica as migrations no banco de `DATABASE_URL` |
| `npm run db:seed` | Cria as agências e os usuários de demonstração |

## Segurança entre agências (multi-tenant)

Duas camadas, para que uma agência nunca veja dados de outra:

1. **Aplicação:** a organização vem sempre da sessão no servidor, nunca do formulário. Toda função em `src/server/` checa o papel da pessoa (`src/lib/permissions.ts`).
2. **Banco (Row Level Security):** as tabelas de negócio têm RLS forçada (`drizzle/0001_rls.sql`). As consultas rodam em `comOrganizacao()` (`src/db/tenant.ts`), que troca para o papel `pauta_app` e define a organização da transação. Sem organização definida, o banco não devolve nenhuma linha.

Os testes em `tests/isolamento.test.ts` tentam ler, alterar, excluir e gravar dados de outra agência e precisam falhar. O GitHub Actions roda lint, testes e build a cada envio.

**Ao criar uma tabela nova de negócio:** inclua `organizationId`, gere a migration e adicione nela `ENABLE`/`FORCE ROW LEVEL SECURITY` e a política, como em `0001_rls.sql`.

## Bio do Instagram

- Na ficha do cliente, a equipe escreve nome, categoria, bio (até 150 caracteres) e link, vendo a prévia do perfil.
- "Enviar para aprovação" coloca a bio no mesmo link de aprovação dos conteúdos. O cliente aprova ou pede alteração, e a resposta aparece na ficha e em Aprovações.
- Mudar o texto depois de enviado cria uma versão nova: a aprovação antiga não vale para texto alterado.

## Permuta

- Lançamento com "Permuta de serviço" guarda o que é trocado e o valor equivalente, mas fica fora dos totais em dinheiro (recebido, a receber, resultado). O financeiro mostra as permutas do mês à parte.
- Cliente marcado como "Paga com permuta" gera a mensalidade já como permuta.

## Acessos das redes dos clientes

- Usuário e senha ficam na ficha do cliente. A senha é gravada criptografada (AES-256-GCM, chave `CREDENCIAIS_KEY` ou, sem ela, uma derivada do `BETTER_AUTH_SECRET`) e nunca vai para a página: só sai do servidor quando alguém clica em Mostrar ou Copiar, e o sistema registra quem foi o último a ver.
- Ver senha: dono, admin, editor e atendimento. Cadastrar e alterar: dono, admin e atendimento. Designer não vê.
- A tabela tem o mesmo isolamento por agência das outras (RLS) e nunca aparece em links públicos nem no painel do dono.

## Versões e aprovação

- Cada conteúdo tem a versão atual e a última versão enviada ao cliente.
- Mudar algo que o cliente vê (título, texto, CTA, hashtags, data, horário, formato, rede) depois do envio cria uma versão nova.
- Se o conteúdo estava aguardando, aprovado ou agendado, a versão nova volta sozinha para aprovação: aprovação antiga não vale para conteúdo alterado.
- O cliente só decide sobre a versão que está vendo. Pedir alteração ou reprovar exige comentário.
- Toda decisão fica registrada com nome, data, horário, versão e origem (link do cliente ou equipe).
- Links de aprovação são por cliente, têm validade e podem ser revogados. O cliente vê só os conteúdos dele que estão aguardando aprovação, nunca os comentários internos.

## Papéis

| Papel | Clientes | Conteúdos | Links de aprovação | Equipe |
| --- | --- | --- | --- | --- |
| Proprietário / Administrador | tudo | tudo | gerar e revogar | convidar, mudar papel, remover |
| Editor | ver, criar, editar | tudo | gerar e revogar | só ver |
| Atendimento | ver, criar, editar | ver, criar, editar | gerar e revogar | só ver |
| Designer | ver | ver e editar | não | só ver |

## Próximas etapas

1. Domínio próprio e serviço de e-mail (Resend), que liga o "esqueci a senha".
2. Cobrança automática dos planos e limites por plano. Por enquanto a cobrança é feita por fora.
3. Notificações.
4. Integrações com redes sociais.
