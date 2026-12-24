-- Painel do dono do sistema: conta clientes, conteúdos e espaço de todas as agências.
-- O papel pauta_painel só lê as colunas abaixo. Nome de cliente, textos, valores e
-- qualquer gravação continuam bloqueados pelo banco. As políticas das agências não mudam.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pauta_painel') THEN
    CREATE ROLE pauta_painel NOLOGIN NOBYPASSRLS;
  END IF;
END $$;
--> statement-breakpoint
GRANT pauta_painel TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO pauta_painel;
--> statement-breakpoint
GRANT SELECT (id, organization_id) ON TABLE clientes TO pauta_painel;
--> statement-breakpoint
GRANT SELECT (id, organization_id, midias) ON TABLE conteudos TO pauta_painel;
--> statement-breakpoint
GRANT SELECT (id, organization_id, tamanho) ON TABLE arquivos TO pauta_painel;
--> statement-breakpoint
CREATE POLICY clientes_painel ON clientes FOR SELECT TO pauta_painel USING (true);
--> statement-breakpoint
CREATE POLICY conteudos_painel ON conteudos FOR SELECT TO pauta_painel USING (true);
--> statement-breakpoint
CREATE POLICY arquivos_painel ON arquivos FOR SELECT TO pauta_painel USING (true);
