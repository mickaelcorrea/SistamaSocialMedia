-- RLS de tarefas e arquivos. Mesma regra de clientes (ver 0001_rls.sql).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tarefas, arquivos TO pauta_app;
--> statement-breakpoint
ALTER TABLE tarefas ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE tarefas FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tarefas_isolamento ON tarefas
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
ALTER TABLE arquivos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE arquivos FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY arquivos_isolamento ON arquivos
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
-- O cliente precisa ser da mesma organização (tarefa interna não tem cliente)
CREATE TRIGGER tarefas_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON tarefas
  FOR EACH ROW WHEN (NEW.cliente_id IS NOT NULL) EXECUTE FUNCTION conteudo_mesma_org();
--> statement-breakpoint
CREATE TRIGGER arquivos_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON arquivos
  FOR EACH ROW EXECUTE FUNCTION conteudo_mesma_org();
