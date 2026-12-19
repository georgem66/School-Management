# EduManage — Setup Guide

This guide covers three ways to run EduManage:

1. **Demo Mode** — zero configuration, runs immediately (best for trying it out and for E2E tests).
2. **Supabase Cloud** — production mode with Postgres, Auth and Row Level Security.
3. **Local Supabase** — full production mode on your machine with Docker (also used by the integration tests).

**Prerequisites:** Node.js **20.9+**, npm, Git. Docker Desktop is required only for local Supabase.

---

## 1. Demo Mode (zero-config)

```bash
git clone https://github.com/georgem66/School-Management.git
cd School-Management
npm install
npm run dev
```

Open <http://localhost:3000>. With no Supabase variables set, the app automatically runs in Demo Mode:

- a seeded school, **Maplewood Academy**, is created in `.data/demo-store.json` (or `/tmp` on Vercel),
- sessions are signed HttpOnly JWT cookies (`jose`) with scrypt password hashes,
- the UI shows a **Demo Mode** badge, and the sign-in page offers one-click role buttons.

### Demo accounts

Password for all accounts: **`demo1234`**

| Role | Email |
|---|---|
| Admin | `admin@demo.com` |
| Teacher | `teacher@demo.com` |
| Student | `student@demo.com` |
| Parent | `parent@demo.com` |

Useful optional variables (put them in `.env.local`):

```env
# Force Demo Mode even if Supabase variables are present
DEMO_MODE=true
# Where the JSON store lives (default: .data/demo-store.json)
DEMO_DATA_FILE=.data/demo-store.json
# Long random secret for signing demo session cookies
DEMO_SESSION_SECRET=replace-with-a-long-random-string
```

Delete `.data/demo-store.json` to return to the seeded state.

---

## 2. Supabase Mode — Supabase Cloud

### 2.1 Create a project

1. Go to <https://supabase.com/dashboard> → **New project**.
2. Choose an organization, name, database password and region. Wait for provisioning.

### 2.2 Apply the schema

The schema lives in `supabase/migrations/20260808000001_edumanage_schema.sql` (tables, enums, indexes, triggers, RLS policies, helper functions and RPCs).

**Option A — Supabase CLI (recommended):**

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

**Option B — SQL Editor:** open the migration file, paste its contents into the Supabase SQL Editor and run it.

Optional: load the demo school and accounts by running `supabase/seed.sql` the same way (via `psql "$DATABASE_URL" -f supabase/seed.sql` or the SQL Editor). Every seeded account uses password `demo1234`. Skip the seed for a clean production database and create your first school from `/signup`.

### 2.3 Configure environment variables

```bash
cp .env.example .env.local
```

Fill in from **Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
SUPABASE_SERVICE_ROLE_KEY=<service_role key>   # server-only — never expose to the browser
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Restart the dev server. The app now uses Supabase Auth instead of the Demo Mode cookie session.

> **Why the service-role key?** It is used only server-side when an admin adds or removes a member account (creating/deleting the `auth.users` row, with rollback on failure). All normal reads and writes use the signed-in user's session client, so RLS applies.

### 2.4 Auth URL configuration

In **Authentication → URL Configuration**:

- **Site URL:** your app origin (e.g. `http://localhost:3000` for local dev, `https://your-domain.com` in production).
- **Redirect URLs:** add `${origin}/auth/confirm` (used by signup confirmation and password reset).

### 2.5 First sign-in

- If you applied `seed.sql`: sign in with `admin@demo.com` / `demo1234`.
- Otherwise go to `/signup`, create your school (name, unique subdomain, admin account) and follow the flow:
  - **Email confirmation enabled** (Supabase default): you receive a confirmation link → `/auth/confirm` → `/onboarding` finishes school creation via the `register_school` RPC.
  - **Email confirmation disabled**: the school is created immediately and you land in the dashboard.

### 2.6 Password reset

`/forgot-password` sends a Supabase reset email that returns to `/auth/confirm?next=/reset-password`; `/reset-password` sets the new password. In Demo Mode no email is sent — the page explains that and points you to the demo accounts.

---

## 3. Local Supabase (Docker)

Requires Docker Desktop and the Supabase CLI (`brew install supabase/tap/supabase`).

```bash
npm run db:start      # supabase start (first run pulls images)
npm run db:reset      # applies supabase/migrations + supabase/seed.sql
npm run db:status     # prints API URL, anon key, service_role key, DB URL
```

Put the printed values into `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY from status>
SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY from status>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Then `npm run dev` and sign in with the seeded accounts (`demo1234`).

Run the integration suite against the local stack:

```bash
eval "$(supabase status -o env | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=' | sed 's/^/export /')"
NEXT_PUBLIC_SUPABASE_URL="$API_URL" \
NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON_KEY" \
SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" \
npm run test:db
```

`npm run test:db` verifies sign-in for seeded users, RLS isolation across roles (students cannot write fees/classes/assignments, teachers cannot touch fees or other teachers' classes, parents see only linked children, anonymous sees nothing), `register_school` tenant isolation and `get_school_stats` scoping.

Stop with `npm run db:stop`.

---

## 4. Verify your setup

```bash
npm run lint
npm run typecheck
npm run test        # 115 unit tests
npm run build       # production build
npm run test:e2e    # 10 Playwright tests in Demo Mode (starts its own server on :3100)
npm run test:db     # 15 Supabase integration tests (needs local Supabase + env)
npm audit           # expect 0 vulnerabilities
```

`npm run verify` runs lint → typecheck → unit tests → build in one go.

---

## 5. Common tasks

| Task | How |
|---|---|
| Reset the demo data | Stop the server and delete `.data/demo-store.json` |
| Force Demo Mode with Supabase env present | Set `DEMO_MODE=true` |
| Add a migration | Create `supabase/migrations/<timestamp>_<name>.sql`, then `supabase db reset` (local) or `supabase db push` (cloud) |
| Update RLS or RPCs | Edit the migration/seed, `supabase db reset`, then `npm run test:db` |
| Change the design tokens | `src/app/globals.css` (`@theme`) — see [DESIGN.md](DESIGN.md) |

If something goes wrong, see [TROUBLESHOOTING.md](TROUBLESHOOTING.md).
