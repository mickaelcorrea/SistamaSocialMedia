-- RLS do financeiro. Mesma regra de clientes (ver 0001_rls.sql).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE lancamentos TO pauta_app;
--> statement-breakpoint
ALTER TABLE lancamentos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE lancamentos FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY lancamentos_isolamento ON lancamentos
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
CREATE TRIGGER lancamentos_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON lancamentos
  FOR EACH ROW WHEN (NEW.cliente_id IS NOT NULL) EXECUTE FUNCTION conteudo_mesma_org();
