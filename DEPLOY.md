# PayrollOS — Deployment

Two-part setup: **Next.js app on Vercel** + **PostgreSQL on your VPS**.

---

## Architecture

```
Browser → Vercel (Next.js app + API routes) → VPS (PostgreSQL)
```

Vercel runs everything — pages and API routes (as serverless functions).
Your VPS only needs to run PostgreSQL and be reachable from Vercel.

---

## Part 1 — Prepare your VPS (PostgreSQL)

### 1a — Install PostgreSQL (if not already)

```bash
sudo apt update && sudo apt install -y postgresql postgresql-contrib
sudo systemctl enable postgresql && sudo systemctl start postgresql
```

### 1b — Create the database and user

```bash
sudo -u postgres psql
```

```sql
CREATE USER pms_user WITH PASSWORD 'Str0ngP@ssword!';
CREATE DATABASE pms_db OWNER pms_user;
GRANT ALL PRIVILEGES ON DATABASE pms_db TO pms_user;
\q
```

### 1c — Allow external connections

Edit `/etc/postgresql/<version>/main/postgresql.conf`:
```
listen_addresses = '*'
```

Edit `/etc/postgresql/<version>/main/pg_hba.conf` — add this line:
```
host    pms_db    pms_user    0.0.0.0/0    scram-sha-256
```

Then restart:
```bash
sudo systemctl restart postgresql
```

### 1d — Open the firewall port

```bash
sudo ufw allow 5432/tcp
```

> **Security note:** `0.0.0.0/0` allows any IP. For tighter security, whitelist only
> Vercel's IP ranges or use a VPN tunnel. Fine for now, revisit before going to production.

### 1e — Test the connection from your local machine

```bash
psql "postgresql://pms_user:Str0ngP@ssword!@YOUR_VPS_IP:5432/pms_db"
```

If it connects, the VPS is ready.

---

## Part 2 — Deploy to Vercel

### 2a — Push code to GitHub

```bash
git add .
git commit -m "ready for deployment"
git remote add origin https://github.com/ogbry/payroll-os.git
git push -u origin main
```

### 2b — Import project on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repo (`ogbry/payroll-os`)
3. Framework preset: **Next.js** (auto-detected)
4. Leave build settings as default — do **not** add a Dockerfile, Vercel builds it natively

### 2c — Set Environment Variables

In Vercel → your project → **Settings → Environment Variables**, add:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | `postgresql://pms_user:Str0ngP@ssword!@YOUR_VPS_IP:5432/pms_db?schema=public` |
| `AUTH_SECRET` | generate below |
| `NEXTAUTH_URL` | `https://your-domain.com` (your Vercel domain) |
| `NODE_ENV` | `production` |

**Generate AUTH_SECRET:**
```bash
openssl rand -base64 32
```

### 2d — Run the database migration

After the first deploy, open Vercel → your project → **Functions** tab, or run locally pointing at the VPS database:

```bash
DATABASE_URL="postgresql://pms_user:Str0ngP@ssword!@YOUR_VPS_IP:5432/pms_db?schema=public" npx prisma migrate deploy
```

Or run it from your local machine — Prisma just needs network access to the VPS.

### 2e — Deploy

Click **Deploy**. Vercel will build and go live at `your-project.vercel.app`.

---

## Part 3 — Attach your domain

1. Vercel → your project → **Settings → Domains** → add your domain
2. Vercel shows you DNS records — add them at your domain registrar:
   - **A record**: `@` → Vercel IP (shown in dashboard)
   - or **CNAME**: `www` → `cname.vercel-dns.com`
3. Update the environment variable:
   ```
   NEXTAUTH_URL=https://your-domain.com
   ```
4. Vercel auto-provisions SSL (Let's Encrypt) — usually takes < 2 minutes

---

## Part 4 — Create the first Super Admin

Open `https://your-domain.com/register` and register the first company + admin account.

---

## Updating the app

```bash
git add .
git commit -m "describe your change"
git push
```

Vercel auto-deploys on every push to `main`. If a deploy adds new Prisma migrations, run:

```bash
DATABASE_URL="postgresql://..." npx prisma migrate deploy
```

---

## Connection pooling (recommended before scaling)

Vercel serverless functions open a new DB connection on every request. Under load this can
exhaust PostgreSQL's connection limit. Add **PgBouncer** on your VPS:

```bash
sudo apt install -y pgbouncer
```

Then point `DATABASE_URL` at PgBouncer (port `6432`) instead of Postgres directly, and append `?pgbouncer=true&connection_limit=1` to the URL.

---

## Quick reference

| Task | Command |
|------|---------|
| Generate AUTH_SECRET | `openssl rand -base64 32` |
| Run migrations (remote DB) | `DATABASE_URL="postgresql://..." npx prisma migrate deploy` |
| Check migration status | `DATABASE_URL="postgresql://..." npx prisma migrate status` |
| Browse DB visually | `DATABASE_URL="postgresql://..." npx prisma studio` |
| TypeScript check before push | `npx tsc --noEmit` |
