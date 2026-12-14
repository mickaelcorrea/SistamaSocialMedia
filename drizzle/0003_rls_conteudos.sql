-- RLS das tabelas de conteúdo. Mesma regra de clientes (ver 0001_rls.sql).
-- links_aprovacao fica sem RLS de propósito: a página pública descobre a
-- organização pelo token. As telas internas sempre filtram por organização.

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE conteudos, conteudo_versoes, comentarios, decisoes, links_aprovacao TO pauta_app;
--> statement-breakpoint
ALTER TABLE conteudos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE conteudos FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY conteudos_isolamento ON conteudos
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
ALTER TABLE conteudo_versoes ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE conteudo_versoes FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY versoes_isolamento ON conteudo_versoes
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
ALTER TABLE comentarios ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE comentarios FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY comentarios_isolamento ON comentarios
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
ALTER TABLE decisoes ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE decisoes FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY decisoes_isolamento ON decisoes
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
-- Um conteúdo só pode pertencer a um cliente da mesma organização
CREATE OR REPLACE FUNCTION conteudo_mesma_org() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM clientes WHERE id = NEW.cliente_id AND organization_id = NEW.organization_id) THEN
    RAISE EXCEPTION 'Cliente não pertence a esta organização';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER conteudos_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON conteudos
  FOR EACH ROW EXECUTE FUNCTION conteudo_mesma_org();
--> statement-breakpoint
CREATE TRIGGER links_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON links_aprovacao
  FOR EACH ROW EXECUTE FUNCTION conteudo_mesma_org();
