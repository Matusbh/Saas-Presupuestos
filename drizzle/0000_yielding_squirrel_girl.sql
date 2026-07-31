CREATE TYPE "public"."estado_presupuesto" AS ENUM('borrador', 'enviado', 'aceptado', 'rechazado');--> statement-breakpoint
CREATE TYPE "public"."rol" AS ENUM('owner', 'guest');--> statement-breakpoint
CREATE TYPE "public"."unidad" AS ENUM('m2', 'h', 'ud', 'ml', 'm3', 'kg');--> statement-breakpoint
CREATE TABLE "clientes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"cif" text,
	"direccion" text,
	"codigo_postal" text,
	"ciudad" text,
	"provincia" text,
	"telefono" text,
	"email" text,
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"cif" text,
	"direccion" text,
	"codigo_postal" text,
	"ciudad" text,
	"provincia" text,
	"telefono" text,
	"email" text,
	"iban" text,
	"logo_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contadores_anuales" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"anio" integer NOT NULL,
	"ultimo_numero" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lineas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"presupuesto_id" uuid NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	"descripcion" text NOT NULL,
	"cantidad" numeric(12, 3) NOT NULL,
	"unidad" "unidad" DEFAULT 'ud' NOT NULL,
	"precio_unitario" numeric(12, 2) NOT NULL,
	"igic_linea" numeric(5, 2),
	"anadida_posteriormente" boolean DEFAULT false NOT NULL,
	"fecha_anadida" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "presupuestos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"cliente_id" uuid NOT NULL,
	"numero" text NOT NULL,
	"anio" integer NOT NULL,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL,
	"titulo" text,
	"descripcion_obra" text,
	"estado" "estado_presupuesto" DEFAULT 'borrador' NOT NULL,
	"igic" numeric(5, 2) DEFAULT '7.00' NOT NULL,
	"condiciones_pago" text NOT NULL,
	"notas" text,
	"fecha_enviado" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"precio_m2_default" numeric(10, 2),
	"precio_hora_default" numeric(10, 2),
	"igic_default" numeric(5, 2) DEFAULT '7.00' NOT NULL,
	"condiciones_pago_default" text DEFAULT 'Forma de pago: 50% al inicio del trabajo, 25% a mitad de obra, 25% restante a la finalización.' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_company_id_unique" UNIQUE("company_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"nombre" text,
	"rol" "rol" DEFAULT 'owner' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contadores_anuales" ADD CONSTRAINT "contadores_anuales_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lineas" ADD CONSTRAINT "lineas_presupuesto_id_presupuestos_id_fk" FOREIGN KEY ("presupuesto_id") REFERENCES "public"."presupuestos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presupuestos" ADD CONSTRAINT "presupuestos_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presupuestos" ADD CONSTRAINT "presupuestos_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "clientes_company_idx" ON "clientes" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contadores_company_anio_unique" ON "contadores_anuales" USING btree ("company_id","anio");--> statement-breakpoint
CREATE INDEX "lineas_presupuesto_idx" ON "lineas" USING btree ("presupuesto_id");--> statement-breakpoint
CREATE UNIQUE INDEX "presupuestos_numero_unique" ON "presupuestos" USING btree ("company_id","numero");--> statement-breakpoint
CREATE INDEX "presupuestos_company_idx" ON "presupuestos" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "presupuestos_cliente_idx" ON "presupuestos" USING btree ("cliente_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" USING btree ("email");