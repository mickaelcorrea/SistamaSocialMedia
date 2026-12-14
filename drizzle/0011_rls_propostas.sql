-- RLS de serviços e propostas. Mesma regra de clientes (ver 0001_rls.sql).
-- links_documento fica sem RLS de propósito, como links_aprovacao (ver 0003).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE servicos, propostas, links_documento TO pauta_app;
--> statement-breakpoint
ALTER TABLE servicos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE servicos FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY servicos_isolamento ON servicos
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
ALTER TABLE propostas ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE propostas FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY propostas_isolamento ON propostas
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
CREATE TRIGGER propostas_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON propostas
  FOR EACH ROW WHEN (NEW.cliente_id IS NOT NULL) EXECUTE FUNCTION conteudo_mesma_org();
