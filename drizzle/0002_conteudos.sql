CREATE TABLE "comentarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"conteudo_id" uuid NOT NULL,
	"versao" integer NOT NULL,
	"interno" boolean DEFAULT true NOT NULL,
	"autor_id" uuid,
	"autor_nome" text NOT NULL,
	"texto" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conteudo_versoes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"conteudo_id" uuid NOT NULL,
	"numero" integer NOT NULL,
	"dados" jsonb NOT NULL,
	"autor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conteudos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"cliente_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"formato" text DEFAULT 'Post' NOT NULL,
	"canal" text DEFAULT 'instagram' NOT NULL,
	"data" date,
	"hora" text,
	"status" text DEFAULT 'ideia' NOT NULL,
	"pilar" text DEFAULT '' NOT NULL,
	"funil" text DEFAULT 'Topo' NOT NULL,
	"legenda" text DEFAULT '' NOT NULL,
	"hashtags" text DEFAULT '' NOT NULL,
	"cta" text DEFAULT '' NOT NULL,
	"responsavel_id" uuid,
	"versao" integer DEFAULT 1 NOT NULL,
	"versao_enviada" integer,
	"checklist" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"criado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "decisoes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"conteudo_id" uuid NOT NULL,
	"versao" integer NOT NULL,
	"decisao" text NOT NULL,
	"comentario" text DEFAULT '' NOT NULL,
	"nome" text NOT NULL,
	"origem" text NOT NULL,
	"link_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "links_aprovacao" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"cliente_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"revogado_em" timestamp with time zone,
	"criado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "links_aprovacao_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_conteudo_id_conteudos_id_fk" FOREIGN KEY ("conteudo_id") REFERENCES "public"."conteudos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_autor_id_user_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conteudo_versoes" ADD CONSTRAINT "conteudo_versoes_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conteudo_versoes" ADD CONSTRAINT "conteudo_versoes_conteudo_id_conteudos_id_fk" FOREIGN KEY ("conteudo_id") REFERENCES "public"."conteudos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conteudo_versoes" ADD CONSTRAINT "conteudo_versoes_autor_id_user_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conteudos" ADD CONSTRAINT "conteudos_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conteudos" ADD CONSTRAINT "conteudos_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conteudos" ADD CONSTRAINT "conteudos_responsavel_id_user_id_fk" FOREIGN KEY ("responsavel_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conteudos" ADD CONSTRAINT "conteudos_criado_por_user_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisoes" ADD CONSTRAINT "decisoes_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisoes" ADD CONSTRAINT "decisoes_conteudo_id_conteudos_id_fk" FOREIGN KEY ("conteudo_id") REFERENCES "public"."conteudos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "links_aprovacao" ADD CONSTRAINT "links_aprovacao_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "links_aprovacao" ADD CONSTRAINT "links_aprovacao_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "links_aprovacao" ADD CONSTRAINT "links_aprovacao_criado_por_user_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comentarios_conteudo_idx" ON "comentarios" USING btree ("conteudo_id","created_at");--> statement-breakpoint
CREATE INDEX "versoes_conteudo_idx" ON "conteudo_versoes" USING btree ("conteudo_id","numero");--> statement-breakpoint
CREATE INDEX "conteudos_org_data_idx" ON "conteudos" USING btree ("organization_id","data");--> statement-breakpoint
CREATE INDEX "conteudos_org_status_idx" ON "conteudos" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "conteudos_cliente_idx" ON "conteudos" USING btree ("cliente_id");--> statement-breakpoint
CREATE INDEX "decisoes_org_idx" ON "decisoes" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "links_org_idx" ON "links_aprovacao" USING btree ("organization_id","cliente_id");