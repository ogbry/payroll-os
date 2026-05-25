# PayrollOS — Deployment (Dokploy on Hetzner VPS)

Everything — Next.js app + PostgreSQL — runs on your Hetzner VPS via Dokploy.
You can access it via IP address now and attach a domain later with zero changes to the code.

---

## Prerequisites

- Dokploy running on your VPS (its own UI is usually on port `3000` — Dokploy will proxy your app on a different port or domain)
- Your code pushed to a GitHub/GitLab repo

---

## Step 1 — Push code to GitHub

```bash
git add .
git commit -m "ready for deployment"
git remote add origin https://github.com/ogbry/payroll-os.git
git push -u origin main
```

---

## Step 2 — Create a PostgreSQL database in Dokploy

1. Dokploy UI → your project → **Add Service** → **Database** → **PostgreSQL**
2. Set:
   - Username: `pms_user`
   - Password: anything strong, e.g. `Str0ngP@ssword!`
   - Database: `pms_db`
3. Save — Dokploy gives you an **internal hostname** like `payrollos-postgres` and a connection string. Copy it.

---

## Step 3 — Create the App in Dokploy

1. Same project → **Add Service** → **Application**
2. Source: **GitHub** → select your repo → branch `main`
3. Build type: **Dockerfile**
4. In **Advanced / Build settings**, set:
   - **Dockerfile target**: `runner`

---

## Step 4 — Set Environment Variables

In your app → **Environment** tab, add these (no quotes):

```env
DATABASE_URL=postgresql://pms_user:Str0ngP@ssword!@payrollos-postgres:5432/pms_db?schema=public
AUTH_SECRET=<generate below>
NEXTAUTH_URL=http://<your-vps-ip>:3000
NODE_ENV=production
```

**Generate AUTH_SECRET** — run this on your local machine or any Linux terminal:
```bash
openssl rand -base64 32
```

> **No domain yet?** Set `NEXTAUTH_URL=http://YOUR_VPS_IP:3000` — it works fine.
> When you add a domain later, just update this one variable and redeploy.

---

## Step 5 — Run the Database Migration

Before starting the app, run migrations once.

In Dokploy → your app → **Terminal** tab:
```bash
npx prisma migrate deploy
```

Or add a **startup command** in Dokploy that runs migrations automatically before each deploy:
```bash
npx prisma migrate deploy && node server.js
```

---

## Step 6 — Deploy

Click **Deploy** in Dokploy. It will:
1. Clone your repo
2. Build the Docker image (`runner` target)
3. Start the container
4. Expose it on the configured port

Access your app at: `http://YOUR_VPS_IP:3000`

---

## Step 7 — Create the first Super Admin account

Open `http://YOUR_VPS_IP:3000/register` in your browser and register the first company + admin account.

---

## Adding a domain later (when ready)

1. Point your domain's **A record** → your Hetzner VPS IP (at your domain registrar)
2. In Dokploy → your app → **Domains** tab → add your domain → enable **HTTPS** (Let's Encrypt auto-configured)
3. Update the environment variable:
   ```
   NEXTAUTH_URL=https://your-domain.com
   ```
4. Click **Redeploy** — done.

---

## Updating the app

```bash
# Local machine — after any code changes:
git add .
git commit -m "describe your change"
git push
```

Then in Dokploy → **Redeploy** (or enable the GitHub webhook for automatic deploys on push).

Migrations run automatically if you set the startup command in Step 5, otherwise run them manually in the terminal after each deploy that adds migrations.

---

## Quick reference

| Task | Command |
|------|---------|
| Generate AUTH_SECRET | `openssl rand -base64 32` |
| Check migration status | `npx prisma migrate status` |
| Browse database visually | `npx prisma studio` (run locally with VPS `DATABASE_URL`) |
| TypeScript check before push | `npx tsc --noEmit` |
