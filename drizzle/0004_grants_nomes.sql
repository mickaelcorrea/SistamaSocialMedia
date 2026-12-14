-- Dentro das transações de negócio (papel pauta_app) precisamos só do nome de quem
-- fez algo (autor de versão, comentário). Libera apenas id e nome, nada de e-mail.
GRANT SELECT (id, name) ON TABLE "user" TO pauta_app;
--> statement-breakpoint
GRANT SELECT (id, name) ON TABLE organization TO pauta_app;
