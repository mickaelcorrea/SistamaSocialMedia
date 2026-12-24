-- Assinaturas do Pauta pertencem ao dono do sistema. O papel das agências ganha acesso
-- automático a tabelas novas (ver 0001_rls.sql), então aqui ele é retirado, e a RLS sem
-- nenhuma política barra qualquer outro papel que não seja o dono das tabelas.
REVOKE ALL ON TABLE assinaturas, pagamentos_assinatura FROM pauta_app;
--> statement-breakpoint
ALTER TABLE assinaturas ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE pagamentos_assinatura ENABLE ROW LEVEL SECURITY;
