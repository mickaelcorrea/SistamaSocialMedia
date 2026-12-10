-- Isolamento entre organizações direto no banco (Row Level Security).
--
-- As consultas de negócio rodam numa transação que faz:
--   SET LOCAL ROLE pauta_app;
--   SELECT set_config('app.org_id', '<id da organização>', true);
-- O papel pauta_app não tem BYPASSRLS, então as políticas valem mesmo que o
-- usuário de conexão seja dono das tabelas ou tenha privilégios altos (como na Neon).
-- Sem app.org_id definido, nenhuma linha é lida ou gravada (falha fechada).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pauta_app') THEN
    CREATE ROLE pauta_app NOLOGIN NOBYPASSRLS;
  END IF;
END $$;
--> statement-breakpoint
GRANT pauta_app TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO pauta_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE clientes TO pauta_app;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO pauta_app;
--> statement-breakpoint
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE clientes FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY clientes_isolamento ON clientes
  USING (organization_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.org_id', true), '')::uuid);
