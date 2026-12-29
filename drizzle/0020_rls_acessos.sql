-- Acessos das redes do cliente: mesma regra de isolamento das outras tabelas de negócio.
-- O painel do dono (pauta_painel) não recebe nada desta tabela.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE acessos_cliente TO pauta_app;
--> statement-breakpoint
REVOKE ALL ON TABLE acessos_cliente FROM pauta_painel;
--> statement-breakpoint
ALTER TABLE acessos_cliente ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE acessos_cliente FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY acessos_cliente_isolamento ON acessos_cliente
  TO pauta_app
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
-- O acesso só pode apontar para um cliente da mesma organização
CREATE TRIGGER acessos_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON acessos_cliente
  FOR EACH ROW EXECUTE FUNCTION conteudo_mesma_org();
