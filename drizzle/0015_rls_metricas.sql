-- RLS dos relatórios. Mesma regra de clientes (ver 0001_rls.sql).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE metricas TO pauta_app;
--> statement-breakpoint
ALTER TABLE metricas ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE metricas FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY metricas_isolamento ON metricas
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
CREATE TRIGGER metricas_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON metricas
  FOR EACH ROW EXECUTE FUNCTION conteudo_mesma_org();
