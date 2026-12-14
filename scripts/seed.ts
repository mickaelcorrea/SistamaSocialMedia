// Dados de demonstração para desenvolvimento: npm run db:seed
// Cria a agência Studio Lumen (com equipe e clientes) e uma segunda agência,
// a Agência Maré, para mostrar que uma não enxerga os dados da outra.
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { eq } = await import("drizzle-orm");
  const { db, pool } = await import("../src/db");
  const { user, member } = await import("../src/db/schema");
  const { auth } = await import("../src/lib/auth");
  const { criarCliente } = await import("../src/server/clientes");
  const { clientes: mock } = await import("../src/lib/mock");

  const SENHA = "demonstracao";

  async function pessoa(nome: string, email: string) {
    const [existe] = await db.select().from(user).where(eq(user.email, email)).limit(1);
    if (existe) return existe.id;
    const r = await auth.api.signUpEmail({ body: { name: nome, email, password: SENHA } });
    return r.user.id;
  }

  const [ja] = await db.select().from(user).where(eq(user.email, "mariana@studiolumen.com.br")).limit(1);
  if (ja) {
    // Base já existe: só completa o que vier de etapas novas (conteúdos)
    const [m] = await db.select().from(member).where(eq(member.userId, ja.id)).limit(1);
    await semearConteudos({ organizationId: m.organizationId, userId: ja.id, papel: "owner" });
    await pool.end();
    return;
  }

  // Studio Lumen
  const mariana = await pessoa("Mariana Costa", "mariana@studiolumen.com.br");
  const lumen = await auth.api.createOrganization({ body: { name: "Studio Lumen", slug: "studio-lumen", userId: mariana } });
  const orgLumen = lumen!.id;
  const equipe: [string, string, string][] = [
    ["Lucas Andrade", "lucas@studiolumen.com.br", "designer"],
    ["Bianca Rocha", "bianca@studiolumen.com.br", "editor"],
    ["Thiago Melo", "thiago@studiolumen.com.br", "atendimento"],
  ];
  for (const [nome, email, papel] of equipe) {
    const id = await pessoa(nome, email);
    await db.insert(member).values({ organizationId: orgLumen, userId: id, role: papel, createdAt: new Date() });
  }

  const dono = { organizationId: orgLumen, userId: mariana, papel: "owner" };
  for (const c of mock) {
    await criarCliente(dono, {
      empresa: c.empresa,
      responsavel: c.responsavel,
      segmento: c.segmento,
      email: c.email,
      whatsapp: c.whatsapp,
      instagram: c.instagram,
      status: c.status,
      inicio: c.inicio,
      vencimentoDia: c.vencimento,
      valorMensal: c.valor,
      servicos: c.servicos,
      canais: c.canais,
      cor: c.cor,
      paleta: c.paleta,
      briefing: c.briefing,
    });
  }

  // Agência Maré: outra organização, outros clientes
  const rafael = await pessoa("Rafael Nunes", "rafael@agenciamare.com.br");
  const mare = await auth.api.createOrganization({ body: { name: "Agência Maré", slug: "agencia-mare", userId: rafael } });
  const outro = { organizationId: mare!.id, userId: rafael, papel: "owner" };
  await criarCliente(outro, { empresa: "Pousada Maré Alta", segmento: "Hotelaria", valorMensal: 2200, canais: ["instagram"] });
  await criarCliente(outro, { empresa: "Surf Shop Onda", segmento: "Varejo", valorMensal: 1300, canais: ["instagram", "tiktok"] });

  await semearConteudos(dono);

  console.log(`Pronto! Entre com mariana@studiolumen.com.br (ou rafael@agenciamare.com.br) e a senha "${SENHA}".`);
  await pool.end();
}

// Conteúdos de exemplo, com datas ao redor de hoje, alguns já com o cliente
async function semearConteudos(dono: { organizationId: string; userId: string; papel: string }) {
  const { listarClientes } = await import("../src/server/clientes");
  const { listarConteudos, criarConteudo, enviarParaAprovacao, mudarStatus, criarLink, decidirPeloLink, listarLinks, revogarLink } = await import("../src/server/conteudos");
  const { conteudos: mockConteudos, clientes: mockClientes } = await import("../src/lib/mock");
  const { hojeSP } = await import("../src/lib/conteudo-ui");
  const { somaDias, diffDias } = await import("../src/lib/utils");

  if ((await listarConteudos(dono)).length > 0) {
    console.log("Os conteúdos de demonstração já existem.");
    return;
  }
  const reais = await listarClientes(dono);
  const idPorEmpresa = new Map(reais.map((c) => [c.empresa, c.id]));
  const desloca = diffDias(hojeSP(), "2026-12-09");

  for (const p of mockConteudos) {
    const empresa = mockClientes.find((c) => c.id === p.clienteId)?.empresa;
    const clienteId = empresa && idPorEmpresa.get(empresa);
    if (!clienteId) continue;
    const c = await criarConteudo(dono, {
      clienteId,
      titulo: p.titulo,
      formato: p.formato,
      canal: p.canal,
      data: somaDias(p.data, desloca),
      hora: p.hora,
      pilar: p.pilar,
      funil: p.funil,
      legenda: p.legenda,
      hashtags: p.hashtags,
      cta: p.cta,
      checklist: p.checklist,
      status: ["aguardando", "alteracao", "aprovado"].includes(p.status) ? "revisao" : p.status,
    });
    if (["aguardando", "alteracao", "aprovado", "agendado", "publicado"].includes(p.status)) await enviarParaAprovacao(dono, c.id);
    if (["alteracao", "aprovado", "agendado", "publicado"].includes(p.status)) {
      const link = await criarLink(dono, clienteId, 7);
      const responsavel = mockClientes.find((x) => x.empresa === empresa)?.responsavel ?? "Cliente";
      await decidirPeloLink(link.token, {
        conteudoId: c.id,
        versao: 1,
        decisao: p.status === "alteracao" ? "alteracao" : "aprovado",
        nome: responsavel,
        comentario: p.status === "alteracao" ? (p.comentarios.find((x) => !x.interno)?.texto ?? "Podem ajustar o texto?") : "",
      });
      if (p.status === "agendado" || p.status === "publicado") await mudarStatus(dono, c.id, p.status);
    }
  }
  // Os links usados para registrar as decisões de exemplo saem de cena; fica um ativo para testar
  for (const { l } of await listarLinks(dono)) await revogarLink(dono, l.id);
  const aurora = idPorEmpresa.get("Café Aurora");
  if (aurora) {
    const link = await criarLink(dono, aurora, 30);
    console.log(`Link de aprovação do Café Aurora: /aprovar/${link.token}`);
  }
  console.log(`${mockConteudos.length} conteúdos de demonstração criados.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
