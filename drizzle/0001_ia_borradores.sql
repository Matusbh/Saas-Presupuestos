CREATE TYPE "public"."fuente_ia" AS ENUM('texto', 'voz');--> statement-breakpoint
CREATE TYPE "public"."origen_linea" AS ENUM('manual', 'ia');--> statement-breakpoint
CREATE TABLE "catalogo_partidas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"concepto" text NOT NULL,
	"unidad" "unidad" DEFAULT 'ud' NOT NULL,
	"precio" numeric(12, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "generaciones_ia" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"presupuesto_id" uuid,
	"fuente" "fuente_ia" DEFAULT 'texto' NOT NULL,
	"texto" text NOT NULL,
	"modelo" text NOT NULL,
	"tokens_entrada" integer,
	"tokens_salida" integer,
	"respuesta" jsonb,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lineas" ADD COLUMN "origen" "origen_linea" DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "lineas" ADD COLUMN "revisada" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "lineas" ADD COLUMN "precio_sugerido" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "ia_habilitada" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "catalogo_partidas" ADD CONSTRAINT "catalogo_partidas_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generaciones_ia" ADD CONSTRAINT "generaciones_ia_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generaciones_ia" ADD CONSTRAINT "generaciones_ia_presupuesto_id_presupuestos_id_fk" FOREIGN KEY ("presupuesto_id") REFERENCES "public"."presupuestos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "catalogo_company_idx" ON "catalogo_partidas" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "generaciones_company_fecha_idx" ON "generaciones_ia" USING btree ("company_id","created_at");