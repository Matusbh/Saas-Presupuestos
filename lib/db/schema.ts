import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  numeric,
  boolean,
  jsonb,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core"
import { relations, sql } from "drizzle-orm"

export const rolEnum = pgEnum("rol", ["owner", "guest"])
export const estadoPresupuestoEnum = pgEnum("estado_presupuesto", [
  "borrador",
  "enviado",
  "aceptado",
  "rechazado",
])
export const unidadEnum = pgEnum("unidad", ["m2", "h", "ud", "ml", "m3", "kg"])
export const origenLineaEnum = pgEnum("origen_linea", ["manual", "ia"])
export const fuenteIaEnum = pgEnum("fuente_ia", ["texto", "voz"])

export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: text("nombre").notNull(),
  cif: text("cif"),
  direccion: text("direccion"),
  codigoPostal: text("codigo_postal"),
  ciudad: text("ciudad"),
  provincia: text("provincia"),
  telefono: text("telefono"),
  email: text("email"),
  iban: text("iban"),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const settings = pgTable("settings", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: uuid("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" })
    .unique(),
  precioM2Default: numeric("precio_m2_default", { precision: 10, scale: 2 }),
  precioHoraDefault: numeric("precio_hora_default", { precision: 10, scale: 2 }),
  igicDefault: numeric("igic_default", { precision: 5, scale: 2 }).notNull().default("7.00"),
  condicionesPagoDefault: text("condiciones_pago_default")
    .notNull()
    .default(
      "Forma de pago: 50% al inicio del trabajo, 25% a mitad de obra, 25% restante a la finalización."
    ),
  // Apagado por defecto: el registro es abierto y la IA cuesta dinero.
  // Solo el operador lo enciende (scripts/activar-ia.ts).
  iaHabilitada: boolean("ia_habilitada").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    nombre: text("nombre"),
    rol: rolEnum("rol").notNull().default("owner"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email)]
)

export const clientes = pgTable(
  "clientes",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    nombre: text("nombre").notNull(),
    cif: text("cif"),
    direccion: text("direccion"),
    codigoPostal: text("codigo_postal"),
    ciudad: text("ciudad"),
    provincia: text("provincia"),
    telefono: text("telefono"),
    email: text("email"),
    notas: text("notas"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("clientes_company_idx").on(t.companyId)]
)

export const contadoresAnuales = pgTable(
  "contadores_anuales",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    anio: integer("anio").notNull(),
    ultimoNumero: integer("ultimo_numero").notNull().default(0),
  },
  (t) => [uniqueIndex("contadores_company_anio_unique").on(t.companyId, t.anio)]
)

export const presupuestos = pgTable(
  "presupuestos",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    clienteId: uuid("cliente_id")
      .notNull()
      .references(() => clientes.id, { onDelete: "restrict" }),
    numero: text("numero").notNull(),
    anio: integer("anio").notNull(),
    fecha: timestamp("fecha", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    titulo: text("titulo"),
    descripcionObra: text("descripcion_obra"),
    estado: estadoPresupuestoEnum("estado").notNull().default("borrador"),
    igic: numeric("igic", { precision: 5, scale: 2 }).notNull().default("7.00"),
    condicionesPago: text("condiciones_pago").notNull(),
    notas: text("notas"),
    fechaEnviado: timestamp("fecha_enviado", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("presupuestos_numero_unique").on(t.companyId, t.numero),
    index("presupuestos_company_idx").on(t.companyId),
    index("presupuestos_cliente_idx").on(t.clienteId),
  ]
)

export const lineas = pgTable(
  "lineas",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    presupuestoId: uuid("presupuesto_id")
      .notNull()
      .references(() => presupuestos.id, { onDelete: "cascade" }),
    orden: integer("orden").notNull().default(0),
    descripcion: text("descripcion").notNull(),
    cantidad: numeric("cantidad", { precision: 12, scale: 3 }).notNull(),
    unidad: unidadEnum("unidad").notNull().default("ud"),
    precioUnitario: numeric("precio_unitario", { precision: 12, scale: 2 }).notNull(),
    igicLinea: numeric("igic_linea", { precision: 5, scale: 2 }),
    anadidaPosteriormente: boolean("anadida_posteriormente").notNull().default(false),
    fechaAnadida: timestamp("fecha_anadida", { withTimezone: true }),
    // Quién propuso la línea. No cambia al revisarla: así queda trazabilidad.
    origen: origenLineaEnum("origen").notNull().default("manual"),
    // Las líneas de la IA nacen sin revisar; las manuales se dan por revisadas.
    revisada: boolean("revisada").notNull().default(true),
    // true = el precio no lo ha puesto el usuario ni sale del catálogo (lo sugirió la IA).
    precioSugerido: boolean("precio_sugerido").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("lineas_presupuesto_idx").on(t.presupuestoId)]
)

export const catalogoPartidas = pgTable(
  "catalogo_partidas",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    concepto: text("concepto").notNull(),
    unidad: unidadEnum("unidad").notNull().default("ud"),
    // Puede faltar: entonces la IA sugiere uno y la línea queda marcada.
    precio: numeric("precio", { precision: 12, scale: 2 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("catalogo_company_idx").on(t.companyId)]
)

// Una fila por cada llamada a la IA: texto original, modelo, tokens y respuesta.
// Sirve para auditar, depurar, contar el límite diario y, más adelante, para la voz.
export const generacionesIa = pgTable(
  "generaciones_ia",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    presupuestoId: uuid("presupuesto_id").references(() => presupuestos.id, {
      onDelete: "set null",
    }),
    fuente: fuenteIaEnum("fuente").notNull().default("texto"),
    texto: text("texto").notNull(),
    modelo: text("modelo").notNull(),
    tokensEntrada: integer("tokens_entrada"),
    tokensSalida: integer("tokens_salida"),
    respuesta: jsonb("respuesta"),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("generaciones_company_fecha_idx").on(t.companyId, t.createdAt)]
)

export const companiesRelations = relations(companies, ({ one, many }) => ({
  settings: one(settings, { fields: [companies.id], references: [settings.companyId] }),
  clientes: many(clientes),
  presupuestos: many(presupuestos),
  users: many(users),
}))

export const clientesRelations = relations(clientes, ({ one, many }) => ({
  company: one(companies, { fields: [clientes.companyId], references: [companies.id] }),
  presupuestos: many(presupuestos),
}))

export const presupuestosRelations = relations(presupuestos, ({ one, many }) => ({
  company: one(companies, { fields: [presupuestos.companyId], references: [companies.id] }),
  cliente: one(clientes, { fields: [presupuestos.clienteId], references: [clientes.id] }),
  lineas: many(lineas),
}))

export const lineasRelations = relations(lineas, ({ one }) => ({
  presupuesto: one(presupuestos, {
    fields: [lineas.presupuestoId],
    references: [presupuestos.id],
  }),
}))

export const usersRelations = relations(users, ({ one }) => ({
  company: one(companies, { fields: [users.companyId], references: [companies.id] }),
}))

export type Company = typeof companies.$inferSelect
export type Settings = typeof settings.$inferSelect
export type Cliente = typeof clientes.$inferSelect
export type Presupuesto = typeof presupuestos.$inferSelect
export type Linea = typeof lineas.$inferSelect
export type User = typeof users.$inferSelect
export type PartidaCatalogo = typeof catalogoPartidas.$inferSelect
