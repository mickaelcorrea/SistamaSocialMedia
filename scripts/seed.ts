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
    console.log("Os dados de demonstração já existem. Nada a fazer.");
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

  console.log(`Pronto! Entre com mariana@studiolumen.com.br (ou rafael@agenciamare.com.br) e a senha "${SENHA}".`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
