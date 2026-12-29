CREATE TABLE "bios_instagram" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"cliente_id" uuid NOT NULL,
	"nome" text DEFAULT '' NOT NULL,
	"categoria" text DEFAULT '' NOT NULL,
	"texto" text DEFAULT '' NOT NULL,
	"link" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'rascunho' NOT NULL,
	"versao" integer DEFAULT 1 NOT NULL,
	"decisao_nome" text,
	"decisao_comentario" text,
	"decisao_versao" integer,
	"decidido_em" timestamp with time zone,
	"enviado_em" timestamp with time zone,
	"atualizado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "permuta" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "clientes" ADD COLUMN "permuta_descricao" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "lancamentos" ADD COLUMN "permuta" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "lancamentos" ADD COLUMN "permuta_descricao" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "metricas" ADD COLUMN "visualizadores" integer;--> statement-breakpoint
ALTER TABLE "metricas" ADD COLUMN "visualizacoes_seguidores" integer;--> statement-breakpoint
ALTER TABLE "metricas" ADD COLUMN "visualizacoes_nao_seguidores" integer;--> statement-breakpoint
ALTER TABLE "bios_instagram" ADD CONSTRAINT "bios_instagram_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bios_instagram" ADD CONSTRAINT "bios_instagram_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bios_instagram" ADD CONSTRAINT "bios_instagram_atualizado_por_user_id_fk" FOREIGN KEY ("atualizado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bios_instagram_cliente_idx" ON "bios_instagram" USING btree ("cliente_id");--> statement-breakpoint
CREATE INDEX "bios_instagram_org_idx" ON "bios_instagram" USING btree ("organization_id");