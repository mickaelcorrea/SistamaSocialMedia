# Pauta: SaaS de gestão para Social Media (protótipo)

Protótipo visual navegável do SaaS para profissionais e agências de Social Media.
**Não tem backend**: todos os dados são fictícios (`src/lib/mock.ts`) e as ações acontecem só na tela.
O objetivo é validar fluxos e telas antes de construir banco, autenticação e pagamentos.

> "Pauta" é um nome provisório.

## Como rodar

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Ver online (GitHub Pages)

O workflow `.github/workflows/pages.yml` gera o site estático e publica a cada push na `main`.
Para ativar, uma vez só: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
O endereço fica `https://mickaelcorrea.github.io/SistamaSocialMedia/`.

> Em conta gratuita do GitHub, o Pages só funciona com o repositório público.

## Telas

| Rota | O que mostra |
| --- | --- |
| `/` | Página comercial com recursos e planos |
| `/login`, `/cadastro` | Login e cadastro em etapas (conta → organização → plano) |
| `/dashboard` | Indicadores, próximas publicações, prazos, faturamento e produtividade |
| `/clientes`, `/clientes/[id]` | CRM com briefing, identidade visual, contrato, conteúdos, tarefas e arquivos |
| `/calendario` | Visão de mês, semana e lista, com filtros e **arrastar para reagendar** |
| `/conteudos` | Kanban do fluxo de produção (ideia → publicado) |
| `/conteudos/[id]`, `/conteudos/novo` | Editor com checklist, comentários internos, versões e geração com IA |
| `/aprovacoes` | Fila de aprovação, links seguros (copiar/revogar) e histórico de decisões |
| `/aprovar/[token]` | **Página pública** de aprovação por link, sem login (ex.: `/aprovar/aurora-7f3k2`) |
| `/portal` | Portal do cliente com login |
| `/ia` | Assistente de IA usando o briefing do cliente, com controle de créditos |
| `/relatorios` | Métricas, gráfico de seguidores, melhores posts e análise para o PDF |
| `/tarefas` | Quadro de tarefas por responsável e cliente |
| `/biblioteca` | Arquivos por cliente e pasta, com uso de armazenamento |
| `/financeiro` | Receitas, despesas, inadimplência e faturamento por cliente |
| `/propostas`, `/contratos` | Propostas a partir do catálogo e contratos |
| `/configuracoes` | Organização, equipe e permissões por papel, redes sociais, notificações e plano |
| `/admin` | Painel do superadministrador: MRR, churn, planos editáveis, assinantes e logs |

## Regras de negócio já simuladas

- Arrastar um conteúdo **aprovado** no calendário cria uma nova versão e o devolve para aprovação.
- Editar um conteúdo aprovado exige criar nova versão.
- O portal do cliente só recebe conteúdos daquele cliente.
- Pedir alteração ou reprovar exige comentário.
- Limites do plano (clientes, colaboradores, armazenamento, créditos de IA) aparecem nas telas.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4, modo claro e escuro
- Ícones: lucide-react

## Próximas etapas

1. Validar telas e fluxos com usuários reais.
2. Base SaaS: PostgreSQL + Prisma, Auth.js, organizações (multi-tenant), papéis e convites.
3. Trocar os mocks por dados reais, módulo por módulo.
4. Pagamentos (Asaas ou Mercado Pago) com webhooks.
5. IA e integrações com redes sociais.
