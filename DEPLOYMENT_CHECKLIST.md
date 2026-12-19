# Production Deployment Checklist

Use this checklist before putting EduManage in front of real schools. EduManage is designed to be deployed on **Vercel** (or any Node.js host) with **Supabase** as the database and auth provider.

## 1. Supabase project

- [ ] Production Supabase project created (separate from staging/dev).
- [ ] `supabase/migrations/20260808000001_edumanage_schema.sql` applied (`supabase db push` or SQL Editor).
- [ ] Seed data applied **only** if you want the demo school; otherwise start clean.
- [ ] Row Level Security enabled on every table (`select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r';`).
- [ ] Helper functions and RPCs (`register_school`, `get_school_stats`, `current_school_id`, `is_admin`, …) are `SECURITY DEFINER` with `SET search_path = ''`.
- [ ] `npm run test:db` passes against a local stack (and ideally a staging project).
- [ ] Database backups / point-in-time recovery enabled (Supabase Pro or your own schedule).

## 2. Environment variables

Set these in **Vercel → Project → Settings → Environment Variables** (Production and Preview as appropriate):

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Server-only. Needed for adding/removing member accounts. Never expose to the browser. |
| `NEXT_PUBLIC_SITE_URL` | ✅ | Public HTTPS origin, e.g. `https://school.example.com` |
| `DEMO_MODE` | — | Leave unset in production. `true` forces Demo Mode. |
| `DEMO_DATA_FILE`, `DEMO_SESSION_SECRET` | — | Only relevant if you deliberately run Demo Mode |

- [ ] No secrets are prefixed with `NEXT_PUBLIC_` except the URL and anon key.
- [ ] No `.env.local` is committed (`.env*` is gitignored except `.env.example`).

## 3. Supabase Auth settings

- [ ] **Site URL** set to your production origin.
- [ ] **Redirect URLs** include `https://<your-domain>/auth/confirm`.
- [ ] Email provider configured (custom SMTP recommended for production deliverability).
- [ ] Password policy / minimum length set in Auth settings.
- [ ] Decide whether email confirmation is required for new admins; the signup flow supports both.

## 4. Build & deploy

- [ ] `npm ci` succeeds from a clean checkout.
- [ ] `npm run verify` passes locally (lint → typecheck → unit tests → production build).
- [ ] `npm run test:e2e` passes locally (Demo Mode, desktop Chromium).
- [ ] `npm audit` reports **0 vulnerabilities**.
- [ ] Deploy (Vercel: import the GitHub repo; framework preset **Next.js**; build `npm run build`, install `npm ci`).
- [ ] HTTPS is enforced (automatic on Vercel; use your own TLS elsewhere).

## 5. Security review

- [ ] `src/proxy.ts` guards all `/dashboard/*` routes.
- [ ] Server actions and repositories enforce role + school scope (covered by unit tests).
- [ ] Supabase RLS blocks cross-role and cross-tenant access (covered by `npm run test:db`).
- [ ] `SUPABASE_SERVICE_ROLE_KEY` exists only in server-side environment variables.
- [ ] Security headers active (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Powered-By` disabled — see `next.config.ts`).
- [ ] Demo Mode is **not** used for real student data.
- [ ] Admin accounts use strong unique passwords.

## 6. Post-deploy smoke test

On the production URL:

- [ ] Landing page, `/privacy`, `/terms` load with no console errors.
- [ ] `/signup` creates a new school and lands in an empty admin dashboard.
- [ ] Admin can add a teacher (temporary password shown once) and the new teacher can sign in.
- [ ] Admin can create a class, add a student with guardian, record attendance, create a fee and mark it paid.
- [ ] Student/parent portals show only their own / linked-child data; restricted URLs redirect with the "not available for your role" notice.
- [ ] Messages and announcements send and read correctly.
- [ ] CSV exports download valid files.
- [ ] Sign out clears the session and `/dashboard` redirects to `/login`.
- [ ] `/api/health` returns `200`.

## 7. Operations

- [ ] Monitoring / error tracking configured (host logs or your provider).
- [ ] Backup restore procedure tested.
- [ ] Rollback plan: Vercel instant rollback to the previous deployment; database migrations are additive and reviewed before `supabase db push`.
- [ ] Dependency update cadence agreed (Dependabot/Renovate + `npm audit`).

## 8. CI

`.github/workflows/ci.yml` runs on every push and pull request:

- install → lint → typecheck → unit tests → production build → Playwright E2E (Demo Mode) → `npm audit --audit-level=high`.

Keep `main` green before deploying.
