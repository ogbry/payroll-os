# PayrollOS

A multi-tenant SaaS payroll management system built for Philippine companies. Handles attendance, requests, leave, payroll computation (SSS, PhilHealth, Pag-IBIG, BIR), and more.

## Tech Stack

- **Framework** — Next.js 16 (App Router) + React 19 + TypeScript
- **Database** — PostgreSQL via Prisma 6
- **Auth** — NextAuth.js v5 (JWT)
- **Styling** — Tailwind CSS v4

---

## Running Locally

### 1. Clone the repo

```bash
git clone https://github.com/ogbry/payroll-os.git
cd payroll-os
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env` file in the root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/payrollos?schema=public"
AUTH_SECRET="your-random-secret-here"
NEXTAUTH_URL="http://localhost:3000"
```

Generate a secure `AUTH_SECRET`:
```bash
openssl rand -base64 32
```

### 4. Set up the database

Make sure PostgreSQL is running, then run migrations:

```bash
npm run db:migrate
```

Optionally seed demo data (creates a demo company + 5 test accounts):

```bash
npm run db:seed
```

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Demo Accounts (after seeding)

| Email | Password | Role |
|-------|----------|------|
| admin@demo.com | admin123456 | Super Admin |
| maria@demo.com | admin123456 | Admin |
| jose@demo.com | admin123456 | Supervisor |
| ana@demo.com | admin123456 | Employee |
| pedro@demo.com | admin123456 | Contractual |

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:push` | Push schema without migrations |
| `npm run db:studio` | Open Prisma Studio (DB GUI) |

---

## Deployment

See [DEPLOY.md](./DEPLOY.md) for full instructions on deploying with Docker on a VPS via Dokploy.
