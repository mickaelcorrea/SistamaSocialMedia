-- RLS dos contratos. Mesma regra de clientes (ver 0001_rls.sql).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE contratos TO pauta_app;
--> statement-breakpoint
ALTER TABLE contratos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE contratos FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY contratos_isolamento ON contratos
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
CREATE TRIGGER contratos_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON contratos
  FOR EACH ROW EXECUTE FUNCTION conteudo_mesma_org();
