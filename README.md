# EduManage — School Management SaaS

[![CI](https://github.com/georgem66/School-Management/actions/workflows/ci.yml/badge.svg)](https://github.com/georgem66/School-Management/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-155e52.svg)](LICENSE)

**EduManage** is an open-source, multi-tenant school management platform for primary and secondary schools. One calm workspace for administrators, teachers, students and parents — student records, classes and enrolment, attendance, assignments, fees, messaging, announcements and reports. Every number on screen comes from real data, and every role sees exactly what it should.

Built with **Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres + Auth + RLS)** — and it runs with **zero configuration** in Demo Mode.

![EduManage landing page](docs/screenshots/landing.png)

---

## Highlights

| Module | What it does |
|---|---|
| **Multi-tenant onboarding** | A school registers itself (name, unique subdomain slug, admin account) and lands in its own isolated tenant. `register_school` RPC + RLS enforce isolation in Supabase Mode; the demo repository enforces the same rules. |
| **Four role portals** | Admin, Teacher, Student and Parent each get a role-aware dashboard, navigation, data scope and server-side authorisation. |
| **People & students** | Admins add staff, parents and admins (one-time temporary passwords), manage students with guardian links, view a full student profile (guardians, classes, attendance, fees) and export CSV. |
| **Classes & enrolment** | Create classes with teacher, room and weekly schedule slots; manage the class roster; view class detail with assignments and attendance summary. |
| **Attendance** | Teachers and admins pick a class and date, mark present / absent / tardy for the roster, and save in bulk. Students and parents see their own history and rate. |
| **Assignments** | Create, edit and delete assignments for a class with due dates and points; students and parents see upcoming / overdue work for their classes. |
| **Fees** | Admins record fees, mark them paid or pending, and see collected vs outstanding; effective "overdue" is derived from the due date. Students and parents see balances for themselves or their children. |
| **Messages & announcements** | Inbox / Sent / Announcements tabs, direct messaging with role-aware recipients, read tracking, announcements with audience, priority and pinning. |
| **Reports** | Admin-only analytics: enrolment by grade, attendance by class, fee collection, assignment status — all computed from live data, with CSV exports. |
| **Settings & account** | School profile (name, contact, currency, timezone), profile name, and password change (Supabase Mode). |
| **Open-source release** | MIT licensed, CI workflow, setup / troubleshooting / deployment docs, design notes and E2E tests. |

### Screenshots

| Admin overview | Students |
|---|---|
| ![Admin dashboard](docs/screenshots/dashboard-admin.png) | ![Students](docs/screenshots/students.png) |
| **Classes** | **Fees** |
| ![Classes](docs/screenshots/classes.png) | ![Fees](docs/screenshots/fees.png) |
| **Reports** | **Teacher attendance** |
| ![Reports](docs/screenshots/reports.png) | ![Attendance](docs/screenshots/attendance.png) |

![Sign in](docs/screenshots/login.png)

---

## Two runtime modes

The **same UI, server actions and repository interface** run in both modes — pick one with environment variables.

| | Demo Mode (zero-config) | Supabase Mode (production) |
|---|---|---|
| **When** | `NEXT_PUBLIC_SUPABASE_URL` / `ANON_KEY` absent, or `DEMO_MODE=true` | Supabase env vars configured |
| **Storage** | Seeded JSON store (`.data/demo-store.json`, `/tmp` on Vercel) | Supabase Postgres |
| **Auth** | Signed HttpOnly JWT cookie (`jose`, HS256) + scrypt password hashes | Supabase Auth (`@supabase/ssr` cookie sessions) |
| **Isolation** | Repository-layer checks + unit tests | Postgres RLS + `SECURITY DEFINER` helpers + server-side role checks |
| **Purpose** | `npm install && npm run dev` works immediately; live demo; Playwright E2E | Real deployments (Supabase Cloud or self-hosted) |

Demo Mode is clearly badged in the UI, and its data resets when you delete the store file.

---

## Quick start (Demo Mode)

Requires **Node.js 20.9+**.

```bash
git clone https://github.com/georgem66/School-Management.git
cd School-Management
npm install
npm run dev
```

Open <http://localhost:3000>. No account, database or `.env` file is needed.

### Demo accounts

Password for every account: **`demo1234`**. On the sign-in page in Demo Mode, click a role button to fill the credentials.

| Role | Email | Who they are |
|---|---|---|
| Admin | `admin@demo.com` | Amara Okafor — runs Maplewood Academy: people, classes, fees, reports |
| Teacher | `teacher@demo.com` | Daniel Mensah — teaches Algebra II, Physics Foundations, Pre-Algebra |
| Student | `student@demo.com` | Thandiwe Dlamini — Grade 10 |
| Parent | `parent@demo.com` | Naledi Dlamini — Thandiwe's parent |

You can also **Start your school** from `/signup` to create a fresh, empty tenant inside Demo Mode and try the onboarding flow end-to-end.

---

## Supabase Mode (production)

1. Create a Supabase project (or use the Supabase CLI locally).
2. Apply the schema and optional demo seed:

   ```bash
   # Option A — Supabase CLI
   supabase link --project-ref <your-project-ref>
   supabase db push                       # applies supabase/migrations/20260808000001_edumanage_schema.sql
   psql "$DATABASE_URL" -f supabase/seed.sql   # optional demo school + accounts

   # Option B — SQL editor: run the migration, then (optionally) seed.sql
   ```

3. Configure environment variables:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   SUPABASE_SERVICE_ROLE_KEY=<service role key>   # server-only: creates/removes member accounts
   ```

4. Restart `npm run dev` (or deploy). The app detects the Supabase variables and switches to Supabase Mode.

> The service-role key is only used server-side to create and delete auth users when an admin adds or removes a member. Reads and writes always go through the signed-in user's session client so RLS applies.

### Local Supabase

```bash
npm run db:start     # supabase start
npm run db:reset     # applies migrations + seed.sql
npm run db:status    # prints API URL and keys for .env.local
npm run test:db      # integration tests: auth, RLS isolation, RPCs
```

---

## Role capability matrix

| Capability | Admin | Teacher | Student | Parent |
|---|:--:|:--:|:--:|:--:|
| Edit school settings | ✅ | — | — | — |
| Add / remove people (staff, parents, admins) | ✅ | — | — | — |
| Create / edit / delete students | ✅ | — | — | — |
| View students | all | all (school) | own record | own children |
| Create / edit / delete classes & enrolments | ✅ | — | — | — |
| View classes | all | own classes | enrolled | children's classes |
| Create / edit / delete assignments | ✅ | own classes | — | — |
| View assignments | all | own classes | enrolled classes | children's classes |
| Record attendance | ✅ | own classes | — | — |
| View attendance | all | own classes | own | children |
| Create / mark paid / delete fees | ✅ | — | — | — |
| View fees | all | — | own | children |
| Send direct messages | ✅ | ✅ | ✅ | ✅ (to staff) |
| Post announcements | ✅ | ✅ | — | — |
| Read announcements | all | all | audience includes student | audience includes parent |
| Reports & CSV exports | ✅ | — | — | — |

Server actions enforce this matrix, and Supabase Mode enforces it again in the database with RLS. Demo Mode enforces it in the repository layer, covered by unit tests.

---

## Tech stack

- **Framework:** Next.js 16 (App Router, Server Components, Server Actions) with React 19 and TypeScript
- **Styling:** Tailwind CSS 4 with a custom editorial design system (`paper`, `ink`, emerald brand, marigold and terracotta accents; Fraunces + Manrope via `next/font`)
- **Database & auth:** Supabase Postgres, Auth, Row Level Security, RPCs
- **Validation:** Zod 4
- **Demo session:** `jose` JWT + Node `scrypt`
- **Icons:** Lucide React; dialogs via Radix UI
- **Testing:** Vitest (unit + Supabase integration), Playwright (E2E)
- **CI:** GitHub Actions

---

## Project structure

```
src/
├── app/
│   ├── page.tsx, privacy/, terms/          # public site
│   ├── (auth)/                             # login, signup, forgot/reset password, onboarding
│   ├── auth/confirm/                       # email confirmation handler
│   ├── dashboard/                          # role-aware pages (layout guard → requireSession)
│   │   ├── page.tsx                        # overview
│   │   ├── students/, students/[id]/       # records & profile
│   │   ├── people/, classes/, classes/[id]/
│   │   ├── attendance/, assignments/, fees/
│   │   ├── messages/, reports/
│   │   └── settings/, account/
│   └── api/health, api/export/[type]/      # health check, CSV exports
├── components/
│   ├── auth/                               # auth forms
│   ├── features/                           # domain components (students, classes, fees, …)
│   ├── layout/                             # app shell, sidebar, header
│   ├── marketing/                          # landing sections
│   └── ui/                                 # design-system primitives
├── lib/
│   ├── auth.ts, auth-actions.ts            # session + auth server actions
│   ├── actions/                            # mutation server actions per module
│   ├── backend/
│   │   ├── types.ts                        # EduRepo interface + DTOs
│   │   ├── demo/                           # seeded JSON store, repo, auth
│   │   └── supabase/                       # clients, repo, auth
│   ├── analytics.ts, format.ts, validation.ts, csv.ts, env.ts, errors.ts
│   └── password.ts
└── proxy.ts                                # /dashboard route guard + Supabase session refresh

supabase/
├── migrations/20260808000001_edumanage_schema.sql
├── seed.sql
└── config.toml

tests/
├── unit/                                   # Vitest: analytics, validation, format, csv, demo auth/repo/CRUD
├── integration/supabase.test.ts            # RLS, RPC, auth against a live Supabase stack
└── e2e/                                    # Playwright: marketing/auth + teacher/student/parent journeys

docs/
├── PLAN.md                                 # audit, architecture, build plan, verification record
└── screenshots/
```

---

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start the dev server (Demo Mode unless Supabase env is set) |
| `npm run build` / `npm run start` | Production build and server |
| `npm run lint` | ESLint (flat config) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest unit tests |
| `npm run test:e2e` | Playwright E2E (starts its own Demo Mode server on port 3100) |
| `npm run test:db` | Supabase integration tests (requires a running Supabase stack + env) |
| `npm run verify` | `lint` → `typecheck` → `test` → `build` |
| `npm run db:start` / `db:stop` / `db:reset` / `db:status` | Supabase CLI wrappers |

### Verification status (as built)

- `npm run lint` — clean
- `npm run typecheck` — clean
- `npm run test` — **115 unit tests pass** (8 files)
- `npm run build` — succeeds with no `.env` (Demo Mode)
- `npm run test:e2e` — **10 Playwright tests pass** (desktop Chromium, Demo Mode)
- `npm run test:db` — **15 Supabase integration tests pass** against local Supabase (`supabase start`)
- `npm audit` — **0 vulnerabilities**

---

## Documentation

- [docs/PLAN.md](docs/PLAN.md) — audit of the original prototype, architecture, build plan, definition of done and verification record
- [SETUP_GUIDE.md](SETUP_GUIDE.md) — step-by-step setup for Demo Mode, local Supabase and Supabase Cloud
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) — common issues and fixes
- [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) — production deployment checklist
- [DESIGN.md](DESIGN.md) — design direction and design-system notes
- [CONTRIBUTING.md](CONTRIBUTING.md) — how to contribute
- [SECURITY.md](SECURITY.md) — security model and vulnerability reporting

---

## Non-goals

EduManage intentionally does **not** include: online assignment submission/grading (assignments track due dates, points and overdue state), payment gateways (fees are recorded and marked paid by an admin), real-time chat or email delivery in Demo Mode, MFA/SSO, a mobile app, i18n, or subscription billing.

---

## License

[MIT](LICENSE) © 2025-2026 Andile Mushwana — anyone may use, copy, modify, merge, publish, distribute, sublicense and sell this software.
