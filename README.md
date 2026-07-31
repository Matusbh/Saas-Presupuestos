# PresuPro

> [Read in English](./README.en.md)

Aplicación web para crear y gestionar presupuestos de obra. Desarrollada para **Jaro Reformas** (empresa familiar, Canarias) como alternativa a hacer presupuestos en Word.

## Características

- Crear, editar y eliminar presupuestos con líneas dinámicas
- Numeración correlativa automática por año (`2026-001`, `2026-002`, ...)
- IGIC (7%) configurable por línea y por defecto en ajustes
- Unidades: m², h, ud, ml, m³, kg
- Estados: borrador → enviado → aceptado / rechazado
- Detección de líneas añadidas tras envío (marcadas como "añadido posteriormente")
- Exportación a PDF (plantilla A4 con cabecera empresa/cliente, totales y condiciones)
- CRUD de clientes
- Ajustes de empresa (nombre, CIF, dirección, IBAN, condiciones de pago por defecto)
- Modo demo sin registro (datos en memoria, sin escritura a BD)

## Stack

| Capa | Tecnología |
|------|-----------|
| Framework | Next.js 16 + TypeScript |
| Estilos | Tailwind CSS + shadcn/ui |
| Base de datos | PostgreSQL (Neon) |
| ORM | Drizzle |
| Auth | Auth.js v5 (JWT) |
| PDF | @react-pdf/renderer |
| Tests | Vitest |
| Deploy | Vercel |

## Configuración local

### Requisitos

- Node.js 20+
- Cuenta en [Neon](https://neon.tech) (PostgreSQL serverless)

### Pasos

```bash
# 1. Clonar e instalar dependencias
git clone <repo-url>
cd presupro
npm install

# 2. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local con tus valores

# 3. Aplicar migraciones
npx tsx scripts/migrate.ts

# 4. Sembrar datos iniciales (empresa + admin)
npx tsx scripts/seed.ts

# 5. Arrancar en desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

### Variables de entorno

```env
DATABASE_URL="postgresql://..."   # Connection string de Neon
AUTH_SECRET="..."                 # openssl rand -base64 32
AUTH_TRUST_HOST=true
```

## Scripts

```bash
npm run dev              # Servidor de desarrollo (Turbopack)
npm test                 # Tests unitarios (Vitest)
npm run test:coverage    # Cobertura
npx tsc --noEmit         # Type check
npx drizzle-kit generate # Generar migración tras cambio de schema
npx tsx scripts/migrate.ts  # Aplicar migraciones
npx tsx scripts/seed.ts     # Sembrar datos iniciales
```

## Deploy en Vercel

1. Conectar repositorio en [vercel.com](https://vercel.com)
2. Añadir variables de entorno en Settings → Environment Variables:
   - `DATABASE_URL` — connection string de la BD de producción
   - `AUTH_SECRET` — valor nuevo generado con `openssl rand -base64 32`
   - `AUTH_TRUST_HOST` — `true`
3. Deploy automático en cada push a `main`

## Credenciales por defecto (desarrollo)

| Campo | Valor |
|-------|-------|
| Email | `admin@jaroreformas.es` |
| Contraseña | `cambia-esto-al-entrar` |

Cambiar en primer inicio de sesión.
