# PresuPro

> [Read in English](./README.en.md)

**[Ver en directo →](https://saas-presupuestos.vercel.app/)**

Aplicación web para crear y gestionar presupuestos de obra. Desarrollada para **Jaro Reformas** (empresa familiar, Canarias) como alternativa a hacer presupuestos en Word. Cualquier empresa de reformas puede registrarse y usarla.

---

## Características

### Presupuestos
- Crear, editar y eliminar presupuestos con líneas dinámicas
- Numeración correlativa automática por año (`2026-001`, `2026-002`, ...)
- IGIC (7%) configurable por línea o como valor por defecto en ajustes
- Unidades: m², h, ud, ml, m³, kg
- Estados: borrador → enviado → aceptado / rechazado
- Detección de líneas añadidas tras el envío, destacadas visualmente como "añadido posteriormente"
- Exportación a PDF: plantilla A4 con cabecera empresa/cliente, tabla de líneas, totales y condiciones de pago

### Clientes
- CRUD completo de clientes con CIF, dirección, teléfono, email y notas
- Protección al borrar: no permite eliminar un cliente con presupuestos asociados

### Empresa y ajustes
- Datos de empresa (nombre, CIF, dirección, teléfono, email, IBAN)
- Valores por defecto para nuevos presupuestos: precio m², precio hora, IGIC, condiciones de pago
- Cambio de contraseña desde ajustes

### Usuarios
- Registro propio: cada empresa crea su cuenta con nombre, email y contraseña
- Aislamiento total por empresa: cada cuenta solo ve sus propios datos
- Modo demo sin registro: prueba la app con datos de ejemplo que se guardan en el navegador durante 1 hora

---

## Stack

| Capa | Tecnología |
|------|-----------|
| Framework | Next.js 16 + TypeScript |
| Estilos | Tailwind CSS 4 + shadcn/ui (Base UI) |
| Base de datos | PostgreSQL serverless (Neon) |
| ORM | Drizzle |
| Auth | Auth.js v5 beta (JWT) |
| PDF | @react-pdf/renderer |
| Tests | Vitest (53 tests, ~96% cobertura de lib/) |
| Deploy | Vercel |

---

## Configuración local

### Requisitos

- Node.js 20+
- Cuenta en [Neon](https://neon.tech) (PostgreSQL serverless gratuito)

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

---

## Scripts

```bash
npm run dev              # Servidor de desarrollo (Turbopack)
npm test                 # Tests unitarios (Vitest)
npm run test:coverage    # Cobertura con reporte v8
npx tsc --noEmit         # Type check
npx drizzle-kit generate # Generar migración tras cambio de schema
npx tsx scripts/migrate.ts  # Aplicar migraciones
npx tsx scripts/seed.ts     # Sembrar datos iniciales
```

---

## Deploy en Vercel

1. Conectar repositorio en [vercel.com](https://vercel.com)
2. Añadir variables de entorno en Settings → Environment Variables:
   - `DATABASE_URL` — connection string de la BD de producción
   - `AUTH_SECRET` — valor nuevo generado con `openssl rand -base64 32`
   - `AUTH_TRUST_HOST` — `true`
3. Deploy automático en cada push a `main`

---

## Credenciales por defecto (seed de desarrollo)

| Campo | Valor |
|-------|-------|
| Email | `admin@jaroreformas.es` |
| Contraseña | `cambia-esto-al-entrar` |

Cambiar desde Ajustes → Cambiar contraseña tras el primer inicio de sesión.
