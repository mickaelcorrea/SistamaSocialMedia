CREATE TABLE "assinaturas" (
	"organization_id" uuid PRIMARY KEY NOT NULL,
	"plano" text NOT NULL,
	"ciclo" text NOT NULL,
	"valor_centavos" integer NOT NULL,
	"pago_ate" date,
	"cancelada" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pagamentos_assinatura" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"valor_centavos" integer NOT NULL,
	"pago_em" date NOT NULL,
	"ate_anterior" date,
	"ate" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assinaturas" ADD CONSTRAINT "assinaturas_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagamentos_assinatura" ADD CONSTRAINT "pagamentos_assinatura_organization_id_assinaturas_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."assinaturas"("organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pagamentos_assinatura_org_idx" ON "pagamentos_assinatura" USING btree ("organization_id","created_at");