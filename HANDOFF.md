# PresuPro — Handoff conversación

Actualizado: 2026-07-31 tras sesión de deploy + rediseño + nuevas features + auditoría de seguridad.

---

## Estado actual: EN PRODUCCIÓN

App desplegada en Vercel. Repo en GitHub conectado con deploy automático en push a `main`.

### Credenciales producción
- DB: Neon rama `production` (única rama)
- Role `neondb_owner` — password rotada (ya no es la expuesta)
- `.env.local` actualizado con nueva password
- Env vars en Vercel configuradas: `DATABASE_URL`, `AUTH_SECRET` (nuevo), `AUTH_TRUST_HOST=true`

### Login app
- Admin: `admin@jaroreformas.es` / `cambia-esto-al-entrar` ← cambiar desde Ajustes → Cambiar contraseña

---

## Lo que YA está hecho

### Fase 10 — Auditoría de seguridad (2026-07-31)
Sin vulnerabilidades críticas. Resumen:
- ✅ Secrets solo en `.env.local` (gitignoreado), cero `NEXT_PUBLIC_*` con datos sensibles
- ✅ Aislamiento multi-tenant correcto: todas las queries filtran por `companyId`
- ✅ `proxy.ts` protege todas las rutas; server actions llaman `requireOwner()` antes de DB
- ✅ Zod en todos los formularios, bcrypt coste 10, CSRF cubierto por Next.js
- ✅ FK constraints impiden borrar clientes con presupuestos

### Fase 1-6 (sesiones anteriores)
Ver historial git. Resumen: auth, CRUD presupuestos + clientes + ajustes, PDF, guest mode, tests.

### Fase 7 — Deploy (esta sesión)
- Password Neon rotada vía MCP
- `.env.local` actualizado
- README.md (español) + README.en.md (inglés) creados
- Repo conectado a Vercel por el usuario, env vars configuradas manualmente

### Fase 8 — Rediseño visual (esta sesión)
- **Paleta**: fondo warm off-white OKLch, sidebar oscuro slate cálido, acento ámbar
- **Fuente**: Geist → Plus Jakarta Sans
- **Layout**: top nav → sidebar izquierda fija (desktop) + nav horizontal (móvil)
- **Logo**: "Presu**Pro**" con "Pro" en ámbar, consistente en sidebar/demo/login
- **Dashboard**: rediseñado con CTA prominente + accesos secundarios con hover
- **Botones**: sombra sutil, hover más definido
- **Demo layout**: header oscuro igual que sidebar principal
- **Animaciones**: fade-in en cambios de página
- **PRODUCT.md**: creado para contexto de diseño (skill impeccable)

### Fase 9 — Nuevas features (esta sesión)
- **Registro de usuarios** (`/registro`): nombre empresa, nombre, email, contraseña ×2
  - Crea company + settings + user en DB, hace auto-login
  - Enlace desde login y de vuelta
  - Fix: `proxy.ts` añadido `/registro` como ruta pública
- **Cambiar contraseña** en Ajustes: verifica contraseña actual, valida nueva ×2, toast de éxito
- **Fix**: totales presupuesto cortados en diálogo demo (bug de overflow horizontal)
- **Fix**: diálogos demo usan `sm:max-w-4xl` para override correcto del default shadcn

---

## Qué queda por hacer

### Prioritario
- [ ] **Cambiar password admin** desde Ajustes → Cambiar contraseña (ya funciona)
- [ ] **Rellenar datos empresa** (CIF, dirección, IBAN) desde Ajustes en la app

### Pendiente funcional
- [ ] **Página de error** amigable (404, 500) — ahora muestra errores genéricos de Next.js
- [ ] **Paginación** en lista de presupuestos — cuando haya muchos se vuelve larga
- [ ] **Búsqueda/filtro** en presupuestos por cliente, estado, fecha

### Pendiente frontend (deferido)
- [ ] **Div `_r_g_`**: comprimido y feo. Localizar en qué pantalla exactamente aparece
- [ ] **Revisión UX general** — la usuaria principal aún no ha usado la versión en producción
- [ ] Posible **logo empresa** en cabecera PDF (campo ya existe en schema como `logo_url`)

### Pendiente técnico
- [ ] **Backup automático DB**: Neon tiene point-in-time restore en Free tier, verificar está activo
- [ ] **Tests**: cubrir server actions de registro y cambio de contraseña
- [ ] **Rate limiting** en `/registro` y `/login` para evitar abuso — sin urgencia para uso familiar, necesario si el SaaS crece
- [ ] **Verificación de email** al registrarse — ahora el registro es abierto sin confirmación; añadir si crece como producto público
- [ ] **JWT no revocable**: si comprometen una sesión, persiste hasta expirar. Para invalidar todas: rotar `AUTH_SECRET` en Vercel env vars. Sin urgencia actual.
- [ ] **`isRedirectError`** importado desde `next/dist/client/components/redirect-error` (ruta interna) — vigilar en actualizaciones de Next.js, puede cambiar

---

## Arquitectura recordatorio
- Next.js 16: `proxy.ts` (NO `middleware.ts`), función `proxy` no `middleware`
- Rutas públicas en `proxy.ts`: `/login`, `/registro`, `/api/auth`, `/demo` (demo redirige internamente)
- DB: Neon HTTP driver (TCP bloqueado en WSL2)
- Auth: Auth.js v5 beta, JWT, providers `owner` + `guest`
- `requireOwner()` en server actions bloquea guest y devuelve `{ userId, companyId, email }`

## Comandos rápidos
```bash
cd /home/matus/Trabajos/Personal/Proyects/Presupuestos/presupro
npm run dev          # localhost:3000
npm test             # tests unitarios
npx tsc --noEmit     # type check
```
