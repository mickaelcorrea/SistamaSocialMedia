CREATE TABLE "metricas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"cliente_id" uuid NOT NULL,
	"mes" text NOT NULL,
	"seguidores" integer,
	"alcance" integer,
	"interacoes" integer,
	"visitas_perfil" integer,
	"cliques_link" integer,
	"analise" text DEFAULT '' NOT NULL,
	"criado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "metricas" ADD CONSTRAINT "metricas_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metricas" ADD CONSTRAINT "metricas_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metricas" ADD CONSTRAINT "metricas_criado_por_user_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "metricas_cliente_mes_idx" ON "metricas" USING btree ("cliente_id","mes");--> statement-breakpoint
CREATE INDEX "metricas_org_idx" ON "metricas" USING btree ("organization_id");