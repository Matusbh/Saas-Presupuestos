# PresuPro

> [Leer en español](./README.md)

**[Live demo →](https://saas-presupuestos.vercel.app/)**

Web application for creating and managing construction quotes. Built for **Jaro Reformas** (family business, Canary Islands) as a replacement for Word-based budgeting. Any construction or renovation company can sign up and use it.

---

## Features

### Quotes
- Create, edit and delete quotes with dynamic line items
- Automatic sequential numbering by year (`2026-001`, `2026-002`, ...)
- IGIC (7%) configurable per line or as a global default in settings
- Units: m², h, ud, ml, m³, kg
- Statuses: draft → sent → accepted / rejected
- Detection of lines added after sending, visually flagged as "added later"
- PDF export: A4 template with company/client header, line items table, totals and payment terms

### Clients
- Full CRUD for clients with tax ID, address, phone, email and notes
- Delete protection: cannot remove a client with associated quotes

### Company & settings
- Company data (name, tax ID, address, phone, email, IBAN)
- Default values for new quotes: price per m², hourly rate, IGIC, payment terms
- Password change from settings

### Users
- Self-registration: each company creates its own account with name, email and password
- Full data isolation per company: each account only sees its own data
- Guest demo mode: try the app with sample data stored in the browser for 1 hour, no sign-up needed

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 + TypeScript |
| Styles | Tailwind CSS 4 + shadcn/ui (Base UI) |
| Database | Serverless PostgreSQL (Neon) |
| ORM | Drizzle |
| Auth | Auth.js v5 beta (JWT) |
| PDF | @react-pdf/renderer |
| Tests | Vitest (53 tests, ~96% lib/ coverage) |
| Deploy | Vercel |

---

## Local setup

### Requirements

- Node.js 20+
- [Neon](https://neon.tech) account (free serverless PostgreSQL)

### Steps

```bash
# 1. Clone and install dependencies
git clone <repo-url>
cd presupro
npm install

# 2. Set up environment variables
cp .env.example .env.local
# Fill in .env.local with your values

# 3. Apply migrations
npx tsx scripts/migrate.ts

# 4. Seed initial data (company + admin user)
npx tsx scripts/seed.ts

# 5. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

```env
DATABASE_URL="postgresql://..."   # Neon connection string
AUTH_SECRET="..."                 # openssl rand -base64 32
AUTH_TRUST_HOST=true
```

---

## Scripts

```bash
npm run dev              # Development server (Turbopack)
npm test                 # Unit tests (Vitest)
npm run test:coverage    # Coverage report (v8)
npx tsc --noEmit         # Type check
npx drizzle-kit generate # Generate migration after schema change
npx tsx scripts/migrate.ts  # Apply migrations
npx tsx scripts/seed.ts     # Seed initial data
```

---

## Deploy to Vercel

1. Connect repository at [vercel.com](https://vercel.com)
2. Add environment variables in Settings → Environment Variables:
   - `DATABASE_URL` — production database connection string
   - `AUTH_SECRET` — new value from `openssl rand -base64 32`
   - `AUTH_TRUST_HOST` — `true`
3. Automatic deploy on every push to `main`

---

## Default credentials (development seed)

| Field | Value |
|-------|-------|
| Email | `admin@jaroreformas.es` |
| Password | `cambia-esto-al-entrar` |

Change from Settings → Change password after first login.
