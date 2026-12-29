-- Bio do Instagram: mesma regra de isolamento das outras tabelas de negócio.
-- O painel do dono (pauta_painel) não recebe nada desta tabela.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE bios_instagram TO pauta_app;
--> statement-breakpoint
REVOKE ALL ON TABLE bios_instagram FROM pauta_painel;
--> statement-breakpoint
ALTER TABLE bios_instagram ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE bios_instagram FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY bios_instagram_isolamento ON bios_instagram
  TO pauta_app
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
--> statement-breakpoint
-- A bio só pode apontar para um cliente da mesma organização
CREATE TRIGGER bios_mesma_org BEFORE INSERT OR UPDATE OF cliente_id, organization_id ON bios_instagram
  FOR EACH ROW EXECUTE FUNCTION conteudo_mesma_org();
