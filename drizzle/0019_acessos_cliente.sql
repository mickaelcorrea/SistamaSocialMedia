CREATE TABLE "acessos_cliente" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"cliente_id" uuid NOT NULL,
	"rede" text DEFAULT 'instagram' NOT NULL,
	"usuario" text NOT NULL,
	"senha_cifrada" text DEFAULT '' NOT NULL,
	"observacao" text DEFAULT '' NOT NULL,
	"atualizado_por" uuid,
	"visto_por" uuid,
	"visto_em" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "acessos_cliente" ADD CONSTRAINT "acessos_cliente_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acessos_cliente" ADD CONSTRAINT "acessos_cliente_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acessos_cliente" ADD CONSTRAINT "acessos_cliente_atualizado_por_user_id_fk" FOREIGN KEY ("atualizado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acessos_cliente" ADD CONSTRAINT "acessos_cliente_visto_por_user_id_fk" FOREIGN KEY ("visto_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "acessos_cliente_idx" ON "acessos_cliente" USING btree ("organization_id","cliente_id");