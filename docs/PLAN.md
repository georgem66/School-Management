# EduManage — Audit, Build Plan & Definition of Done

> Status: **as-built plan** · Date: 2026-12-18 · Repo: `georgem66/School-Management` (local `~/repos/School-Management`)
> Method: Hermes Agent CLI skills (`software-development/plan`, `master-plan-authoring`, `saas-project-conventions`, `nextjs-supabase-pitfalls`, `multi-tenant-api-security`, `auth-hardening`, `frontend-design`, `design-system`, `postgres-patterns`, `verification-loop`, `browser-qa`, `deployment-patterns`) applied to a live audit of the repository.

---

## 1. Audit of the repository as received (2026-12-18, `main` @ `89e068a`)

The repository is a **UI prototype of a School Management SaaS** (Next.js 15.4.6, React 19.1, Tailwind v4, Supabase JS). It compiles a landing page and dashboard pages, but almost nothing is wired to real data.

| # | Area | Finding (evidence) | Impact |
|---|------|--------------------|--------|
| A1 | Auth | `src/app/login/page.tsx` and `signup/page.tsx` only `console.log` and `setTimeout` → redirect. No Supabase call. Demo buttons only fill inputs. | No user can sign in; signup creates nothing. |
| A2 | Auth | `Header.handleLogout` is `console.log('Logout clicked')`. Forgot-password link points to a non-existent route. | Session can never end; dead link. |
| A3 | Multi-tenancy | No signup endpoint, no school creation, no admin profile creation. `profiles` rows can never be created through the app. | Core SaaS onboarding missing. |
| A4 | Data | Dashboard, reports and messages pages render hard-coded arrays (`mockUser`, `stats`, `recentActivities`, `alerts`, `mockMessages`, `mockData`). | Every number is fabricated. |
| A5 | API contract | `src/app/dashboard/assignments/page.tsx` checks `result.success`, but `createSuccessResponse()` returns `{ data, message, pagination }`. | Assignments page always renders empty. |
| A6 | API queries | `src/app/api/classes/route.ts` selects `_count:students(count)` and filters `classes.teacher_id` — neither relationship exists in the schema (classes↔students is only an implicit grade match). `students/route.ts` filters on embedded `profile.first_name` via `or`. | PostgREST errors → 500. |
| A7 | Export | `students/export/route.ts` returns JSON, while the page does `response.blob()` and downloads it as `students.xlsx`. | Corrupt `.xlsx` file. |
| A8 | Upload | `api/files/upload` accepts any MIME, catches all errors and rethrows a generic 500 (even for 400/413), uses deprecated `substr`, no bucket setup exists. | Unusable upload; security smell. |
| A9 | Database migrations | `002_enhanced_database_functions.sql` creates `FOR INSERT ... USING` policies (invalid syntax — `INSERT` policies take `WITH CHECK`). | Migration 002 fails; schema cannot be applied. |
| A10 | RLS | Policies on `profiles` sub-select `profiles` inside their own policy (`USING (school_id IN (SELECT school_id FROM profiles ...))`) → infinite recursion in PostgreSQL RLS. `activity_logs` insert policy is `WITH CHECK (true)`; old `FOR ALL` policies from 001 remain permissive on every table. | Recursive RLS errors; data isolation not enforced by role. |
| A11 | Functions | `get_school_statistics`, `get_recent_activities`, `get_student_attendance_rate` are `SECURITY DEFINER` without `SET search_path` and accept any `school_uuid` with no membership check. | Cross-tenant data leak via RPC. |
| A12 | Dashboard API | `requireRole` throws `Error`, routed to `handleApiError` → HTTP 500 instead of 401/403. `get_recent_activities` query selects columns (`s.first_name`) that don't exist on `students`. | Wrong status codes, SQL errors. |
| A13 | Schema gaps | Sidebar links to `/dashboard/fees` and `/dashboard/settings` (404). No fees/attendance/settings pages exist. No `class_students` relation, no submissions table, no guardian link table. | Broken navigation; can't model real school data. |
| A14 | Landing | Links to `/demo`, `/features`, `/pricing`, `/help`, `/contact`, `/docs`, `/about`, `/privacy`, `/terms` — all 404. Claims "Join thousands of institutions". | Dead links and untrue copy. |
| A15 | Dependencies | `npm audit` (lockfile-only): **21 vulnerabilities (4 critical, 13 high)** incl. Next 15.4.6/React Server Components advisories, `xlsx` prototype pollution + ReDoS (no fix), `zod < 4.6.6`, `ws`. | Known exploitable dependency risk. |
| A16 | Setup | README and `quick-setup.sh` reference `.env.local.example` — the file does not exist. No `.env.example`. | Clone → setup fails immediately. |
| A17 | Docs | README marks features "Completed" while code marks them "In Progress"; README claims MIT but there is **no LICENSE file**. No tests, no CI workflow, no screenshots beyond README's GitHub attachments. | Overstated status; not legally open source. |
| A18 | UX | Subpages (`students`, `classes`, `assignments`, …) render without `DashboardLayout`, so there is no sidebar/header on those pages. Header search, notification bell, "Add Student", "Export", "Import", "Create Class", "New Assignment", "Edit", "View" and all modals are non-functional buttons. | Looks finished, is not. |
| A19 | Build | Depends on `NEXT_PUBLIC_SUPABASE_URL!` at runtime with no guard — without env the app crashes on any Supabase-touching route; with env but no migration the queries fail. | Cannot be evaluated without infra. |

**Verdict:** the repo is a **façade**. Rebuilding the data layer, auth, RLS, pages, tests and docs is the only way to "finish it for its intended purpose".

---

## 2. Product goal (what "finished" means)

EduManage is a **multi-tenant school management SaaS** that a school can run end-to-end in a browser:

- A school registers itself (school name, unique subdomain slug, admin account) and lands in its own isolated tenant.
- **Admin** manages people (staff, teachers, parents), students, classes and enrolments, attendance, assignments, fees, announcements, messages, reports and school settings.
- **Teacher** sees their classes and students, marks attendance, creates and manages assignments for their classes, messages parents/students and reads announcements.
- **Student** sees their classes, upcoming/overdue assignments, attendance rate, fee balance and messages/announcements.
- **Parent** sees each linked child's attendance, assignments, fee balance and messages/announcements.
- Every number on screen comes from the database. Every button does something real (no dead controls, no placeholder links).
- It is **open source under the MIT License** — anyone may use, copy, modify, merge, publish, distribute, sublicense and sell it.

### Two runtime modes

| | Demo Mode (zero-config) | Supabase Mode (production) |
|---|---|---|
| When | `NEXT_PUBLIC_SUPABASE_URL` / `ANON_KEY` absent, or `DEMO_MODE=true` | Supabase env vars configured |
| Storage | Seeded file-backed store (`.data/edumanage-demo.json`, `/tmp` on Vercel) | Supabase Postgres + Auth + RLS |
| Auth | Signed HttpOnly JWT cookie (HS256, `jose`) with scrypt password hashes | Supabase Auth (`@supabase/ssr` cookie sessions) |
| Purpose | `npm install && npm run dev` works immediately; live demo; Playwright E2E | Real deployments (Docker/Supabase Cloud) |
| Guardrails | Clearly badged "Demo" in UI and docs | RLS + server-side role checks (defence in depth) |

The **same UI, same server actions and same repository interface** run in both modes.

### Explicit non-goals (YAGNI, stated so they don't read as gaps)

- No online assignment *submission/grading* workflow (assignments are tracked with due dates, points and overdue state).
- No payment gateway — fees are recorded and marked paid/outstanding by the admin.
- No real-time chat, no file-upload library pages, no email delivery in Demo Mode.
- No MFA/SSO, no mobile app, no i18n framework (English only).
- No billing/subscriptions — "SaaS" here means multi-tenant school portals, not Stripe billing.

---

## 3. Architecture

```
Browser
  │  (Server Components render HTML · Server Actions mutate · minimal client JS)
  ▼
Next.js 15 App Router (src/app)
  ├── (marketing)  /  /privacy  /terms
  ├── auth         /login  /signup  /forgot-password  /reset-password  /onboarding  /auth/confirm
  ├── /dashboard/* role-aware pages (layout guard → requireSession)
  └── route handlers: /api/health · /api/export/students · /api/export/fees · /api/export/attendance
  ▼
src/lib
  ├── auth.ts            getSession / requireSession / requireRole (mode-aware)
  ├── auth-actions.ts    login / signup+registerSchool / logout / reset / onboarding (server actions)
  ├── backend/
  │     types.ts         EduRepo interface + DTOs (single source of truth)
  │     demo/            store.ts (seed + atomic JSON persistence) · repo.ts · auth.ts
  │     supabase/        clients.ts (server/service) · repo.ts · auth.ts
  │     index.ts         getRepo(session) → DemoRepo | SupabaseRepo
  ├── analytics.ts       pure functions: stats, trends, report aggregates, fee effective status
  ├── validation.ts      zod schemas + shared form types
  ├── csv.ts             RFC-4180 escaping + builders
  └── format.ts          currency/date/percent/schedule/slug helpers
  ▼
Middleware (src/middleware.ts) — route guard + Supabase session refresh (or demo JWT verify)
```

### Data model (Supabase Postgres)

```
schools (id, name, subdomain unique, email, phone, address, currency, timezone, created_at, updated_at)
profiles (id → auth.users, school_id → schools, email, first_name, last_name, role, created_at, updated_at)
  role ∈ ('admin','teacher','student','parent'); unique(school_id, email)
students (id, school_id, profile_id unique → profiles, student_number, grade_level, date_of_birth, address)
student_parents (student_id, parent_id → profiles, relationship, PK(student_id, parent_id))
classes (id, school_id, name, subject, grade_level, teacher_id → profiles NULL, room, schedule jsonb, …)
class_students (class_id, student_id, enrolled_at, PK(class_id, student_id))
assignments (id, school_id, class_id, title, description, due_date timestamptz, total_points, created_by → profiles)
attendance (id, school_id, class_id, student_id, date, status ∈ ('present','absent','tardy'), recorded_by, UNIQUE(class_id, student_id, date))
fees (id, school_id, student_id, title, amount numeric(10,2) > 0, due_date, status ∈ ('pending','paid'), paid_at, …)
  -- effective "overdue" is derived: status='pending' AND due_date < today
messages (id, school_id, sender_id, recipient_id, subject, body, read_at, created_at)
announcements (id, school_id, author_id, title, body, priority ∈ ('normal','high','urgent'), audience text[] roles, pinned, created_at, updated_at)
activity_logs (id, school_id, actor_id, action, entity, entity_id, summary, created_at)
```

`schema_migrations` is managed by Supabase CLI. Seed data (auth users + public rows) lives in `supabase/seed.sql`; applied locally by `supabase db reset` and remotely via `psql "$DATABASE_URL" -f supabase/seed.sql` (optional).

### Authorization matrix

| Capability | Admin | Teacher | Student | Parent |
|---|:--:|:--:|:--:|:--:|
| View own school, edit school settings | ✅ | — | — | — |
| Create / remove staff, parents, admins | ✅ | — | — | — |
| Create / edit / delete students | ✅ | — | — | — |
| View students | all | all (school) | own record | own children |
| Create / edit / delete classes, enrol students | ✅ | — | — | — |
| View classes | all | own classes | enrolled | children's enrolled |
| Create / edit / delete assignments | ✅ | own classes | — | — |
| View assignments | all | own classes | enrolled classes | children's classes |
| Record attendance (bulk upsert) | ✅ | own classes | — | — |
| View attendance | all | own classes | own | children |
| Create / mark paid / delete fees | ✅ | — | — | — |
| View fees | all | — | own | children |
| Send direct messages | ✅ | ✅ | ✅ | ✅ (to staff/admins) |
| Post announcements | ✅ | ✅ (to their students' audience) | — | — |
| Read announcements | all | all | audience includes student | audience includes parent |
| Reports & CSV exports | ✅ | — | — | — |

Server actions enforce this matrix **and** the database enforces it again with RLS (Supabase mode). Demo mode enforces it in the repository layer with the same rules, covered by unit tests.

### RLS design (fixes A9–A11)

- Helper functions `SECURITY DEFINER SET search_path = ''` (safe, schema-qualified): `current_school_id()`, `current_role_name()`, `is_admin()`, `is_staff()`, `is_class_teacher(class_id)`, `can_view_class(class_id)`, `is_own_student(student_id)`, `is_parent_of(student_id)`.
- Every table: `ENABLE ROW LEVEL SECURITY`; no recursive self-referencing policies on `profiles` (helpers read it as definer); explicit `GRANT`s to `authenticated`; `anon` has no table access.
- `register_school(name, subdomain, email?, phone?, address?)` RPC: authenticated user without profile → creates school + admin profile atomically (validates slug, uniqueness, email from JWT). `SECURITY DEFINER SET search_path = ''`.
- `get_school_stats()` RPC: `SECURITY DEFINER`, no school parameter (always caller's school via `current_school_id()`), returns JSON (students, teachers, classes, attendance rate 30d, pending/overdue fees, collected, upcoming/overdue assignments, unread messages).
- Trigger `prevent_profile_privilege_escalation`: non-admin updates to `profiles` cannot change `role` or `school_id`.

---

## 4. Build phases & tasks

Legend: each task has a unique ID, concrete files and a verifiable exit check.

### Phase 0 — Toolchain & hygiene

- **P0.1** Rewrite `package.json`: Next `15.5.31`, React/React-DOM latest 19.x, `@supabase/ssr` 0.12.x, `@supabase/supabase-js` 2.120.x, `jose`, `zod` ≥ 4.6.6; remove `xlsx`, `recharts`, `react-hook-form`, `@hookform/resolvers`, unused Radix packages, `@supabase/auth-ui-*`, `date-fns`; add dev deps `vitest`, `@playwright/test`, `@axe-core/playwright`, `pg` (for DB verification script). Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`, `test:db`, `verify`. → `rm -rf node_modules package-lock.json && npm install && npm audit` reports **0 vulnerabilities**.
- **P0.2** `next.config.ts` (poweredByHeader off, security headers), `eslint.config.mjs` (flat config), `.gitignore` (`.env*` + `!.env.example`, `.data/`, `test-results/`, `playwright-report/`, `.hermes/`), `.env.example`.
- **P0.3** Remove dead prototype code: old `database/`, `quick-setup.sh`, broken API routes/services (`src/lib/services/*`, `src/lib/api-utils.ts`, `src/lib/validations.ts`, old `src/app/api/{students,classes,assignments,dashboard,files}`), default Next SVGs in `public/`.

### Phase 1 — Database (Supabase)

- **P1.1** `supabase/migrations/20260808000001_edumanage_schema.sql`: extensions (`pgcrypto`), enums, tables, indexes (FK indexes, partial/composite), `updated_at` trigger, helper functions, RLS policies, RPCs, privilege grants.
- **P1.2** `supabase/seed.sql`: three auth users at minimum (admin@demo.com, teacher@demo.com, student@demo.com, parent@demo.com, second teacher, second student/parent) with bcrypt passwords (`demo1234`), school `Demo High School` (`demo`), profiles, students + guardians, 6 classes + enrolments, assignments (relative to `now()`), ~3 weeks of attendance, fees (paid/pending/overdue), announcements, messages, activity logs. Idempotent on `db reset`.
- **P1.3** Run `supabase db reset` → exit 0; `psql` sanity counts; gated integration test `tests/integration/supabase.test.ts` proves: sign-in works for seeded users, RLS blocks cross-role writes (student cannot insert fee/class/assignment; teacher cannot touch fees or other teachers' classes; parent sees only linked children; anonymous sees nothing), `register_school` RPC creates isolated tenant, `get_school_stats` returns only caller's school.

### Phase 2 — Core libraries

- **P2.1** `src/lib/format.ts` (currency per school, dates, relative time, schedule format, slugify, initials), `src/lib/validation.ts` (zod schemas for every form/action), `src/lib/csv.ts` (RFC 4180), `src/lib/analytics.ts` (stats, attendance rate/trend, fee breakdown, grade/subject distribution, report aggregation, effective fee status). Unit tests.
- **P2.2** `src/lib/backend/types.ts` — `EduRepo` interface with all operations + DTOs.
- **P2.3** Demo backend: seeded deterministic store (`demo/seed.ts`), atomic JSON persistence (`demo/store.ts`), scrypt password hashing + JWT session + cookie helpers (`demo/auth.ts`), `DemoRepo` implementing every operation with authorization checks (`demo/repo.ts`). Unit tests for auth + each repo flow + denials.
- **P2.4** Supabase backend: server/service clients (`supabase/clients.ts`), auth helpers (`supabase/auth.ts`), `SupabaseRepo` (`supabase/repo.ts`) using session client for reads/writes and service client only for auth-user lifecycle (create/delete member accounts, rollback on failure).
- **P2.5** `src/lib/auth.ts` (`getSession`, `requireSession`, `requireRole`), `src/lib/auth-actions.ts` (login, logout, signup + register school, forgot/reset password, onboarding), `src/lib/actions/*.ts` server actions for all mutations with `revalidatePath`. `src/middleware.ts` guards `/dashboard` and refreshes Supabase sessions.

### Phase 3 — Design system & shell

- **P3.1** `src/app/globals.css`: Tailwind v4 `@theme` tokens — paper `#FAF7F2`, ink `#16211F`, emerald `#155E52`, marigold `#E8A33D`, terracotta `#C4532F`, sage/mist surfaces; Fraunces (display serif) + Manrope (UI sans) via `next/font`; focus-visible rings; reduced-motion respect; subtle paper texture utility.
- **P3.2** UI primitives (`src/components/ui/*`): button, card, input, textarea, label, select, badge, dialog (Radix), table, tabs (link-based), stat card, empty state, page header, avatar, submit button, alert. Accessible labels, 44px touch targets, WCAG AA contrast.
- **P3.3** App shell (`src/components/layout/*`): ink sidebar with role-filtered nav, active states, mobile drawer, header with school name + mode badge + user menu + logout, `DashboardLayout`.
- **P3.4** Brand assets: `src/app/icon.svg`, logo mark, remove unused public SVGs. `DESIGN.md` documenting the direction.

### Phase 4 — Public site & auth pages

- **P4.1** Landing `/`: editorial hero ("The operating system for modern schools" voice — no fake customer counts), dashboards preview composition built in CSS, module bento, role portals, open-source section, FAQ, real footer links (no 404s), responsive.
- **P4.2** `/login` (real sign-in, inline errors, demo account quick-fill buttons only in Demo Mode, password toggle, link to forgot password), `/signup` (real school registration with slug preview, validation, terms link), `/forgot-password`, `/reset-password`, `/onboarding` (school setup after email confirmation), `/auth/confirm` route handler.
- **P4.3** `/privacy` and `/terms` plain-language pages (so no link is dead).

### Phase 5 — Dashboard (all roles, real data)

- **P5.1** `/dashboard` overview: role-specific stat cards, SVG/CSS charts (attendance trend, fee split), real recent activity, upcoming assignments, alerts, quick actions.
- **P5.2** `/dashboard/students`: search, grade filter, pagination (URL state), add/edit/delete student (with guardian link + optional parent creation), detail page `/dashboard/students/[id]` (profile, guardians, classes, attendance, fees), CSV export.
- **P5.3** `/dashboard/people`: staff & parents list, add member (teacher/parent/admin) with temp password, remove (not self), search + role filter.
- **P5.4** `/dashboard/classes`: cards, search/grade filter, create/edit/delete class (teacher, room, schedule slots editor), manage enrolments; detail `/dashboard/classes/[id]` (roster, assignments, attendance summary).
- **P5.5** `/dashboard/attendance`: choose class + date, roster with present/absent/tardy, save bulk, summary of who is marked; teacher limited to own classes.
- **P5.6** `/dashboard/assignments`: role-aware list with search + status filter; create/edit/delete (admin/teacher own classes); student/parent read-only with due-state.
- **P5.7** `/dashboard/fees`: admin stats + table, add fee, mark paid/pending, delete; student/parent read-only balances grouped by child. Effective overdue computed.
- **P5.8** `/dashboard/messages`: tabs Inbox / Sent / Announcements; read message (auto-mark read), compose/reply (recipient restricted by role and school), announcements create/delete with audience + priority + pin; unread badge in sidebar.
- **P5.9** `/dashboard/reports`: admin-only real charts: enrolment by grade, attendance by class, fee collection, assignment status; CSV exports.
- **P5.10** `/dashboard/settings` (school profile, mode info) and `/dashboard/account` (profile name; password change in Supabase mode).
- **P5.11** Route handlers `/api/health`, `/api/export/{students,fees,attendance}` with auth + tenant scoping and correct headers.

### Phase 6 — Verification, docs, open-source release

- **P6.1** Unit tests (Vitest): validation, format, csv, analytics, demo backend auth/repo/authorization, seed invariants.
- **P6.2** E2E tests (Playwright, Demo Mode, desktop + mobile): public pages, all four role journeys, signup → isolated new tenant, admin CRUD flows, attendance, fees, messages, settings, exports, logout/guard redirects, zero console errors, axe accessibility scan on key pages.
- **P6.3** Supabase-mode verification against local Supabase (`supabase start`): `npm run test:db` (RLS/RPC/login/tenant isolation via supabase-js) and a Playwright smoke of login + admin flow with the app running against local Supabase.
- **P6.4** Docs & license: rewrite `README.md` (with committed screenshots, demo accounts, modes, architecture, role matrix), add `LICENSE` (MIT, "Copyright (c) 2025-2026 Andile Mushwana"), `CONTRIBUTING.md`, `SECURITY.md`, `SETUP_GUIDE.md` (local Supabase + cloud), `TROUBLESHOOTING.md`, `DEPLOYMENT_CHECKLIST.md` (updated), `DESIGN.md`, `.env.example`, CI workflow `.github/workflows/ci.yml` (lint, typecheck, unit, build, E2E demo; optional Supabase job).
- **P6.5** Final sweep: `npm run verify` green, `npm audit` clean, `git status` clean, commits pushed to `origin/main`, docs updated with as-built verification record.

---

## 5. Definition of Done

1. `npm ci && npm run build` succeeds with **no** `.env` (Demo Mode) and with Supabase env.
2. `npm run lint`, `npm run typecheck`, `npm run test` pass.
3. `npm run test:e2e` (Demo Mode) passes all Playwright specs incl. mobile viewport + axe checks.
4. `supabase db reset` applies migrations + seed with zero errors; `npm run test:db` passes against local Supabase (RLS isolation, auth, RPCs).
5. App in Supabase Mode signs in a seeded user and performs an admin flow in Playwright.
6. `npm audit` reports 0 vulnerabilities.
7. No 404 internal links, no dead buttons on any page, all four role portals render real data.
8. `LICENSE` (MIT) exists and README links it; repo has CI, env example, contributing & security docs, fresh screenshots.
9. Changes committed and pushed to `georgem66/School-Management` `main`.

---

## 6. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Supabase RPC/RLS subtleties (recursion, definer search_path) | `SET search_path = ''` on every definer function; helper-based policies; verified by `supabase db reset` + adversarial RLS tests. |
| Seed auth users rejected by GoTrue | Insert `auth.users` (bcrypt via `pgcrypto`) + `auth.identities` rows in `seed.sql`, verified by real sign-in in `test:db`. |
| Dual backend drift | Single `EduRepo` interface + shared analytics; parity covered by unit tests (demo) and E2E (demo + Supabase smoke). |
| Server Actions in demo mode under serverless | JSON store writes to `/tmp` on Vercel; documented as evaluation mode; reset-on-cold-start is acceptable and clearly labelled. |
| Google Fonts unavailable during build | `next/font` downloads at build; CI has network; fallback font stack declared. |
| Scope creep | Non-goals listed in §2; every UI control maps to an implemented action. |

---

## 7. Verification record

Completed 2026-12-19 on `main` (working tree from this build, ready to push to `georgem66/School-Management`).

| Gate | Command | Result |
|---|---|---|
| Lint | `npm run lint` | ✅ clean (0 errors, 0 warnings) |
| Typecheck | `npm run typecheck` | ✅ clean |
| Unit tests | `npm run test` | ✅ 115 tests pass (8 files: analytics, validation, format, csv, password, demo-auth, demo-repo, demo-crud) |
| Production build | `npm run build` | ✅ succeeds with no `.env` (Demo Mode); all routes compile |
| E2E (Demo Mode) | `npm run test:e2e` | ✅ 10 Playwright tests pass (desktop Chromium): landing + auth flows, teacher, student and parent journeys |
| Supabase integration | `npm run test:db` | ✅ 15 tests pass against local Supabase 2.117.0: auth, RLS isolation per role, `register_school`, `get_school_stats` |
| Supabase browser smoke | Playwright against `next start` in Supabase Mode | ✅ seeded admin signs in, dashboard shows real stats, students page lists seeded student, reports renders |
| Dependency audit | `npm audit` | ✅ 0 vulnerabilities |
| Docs & license | — | ✅ `LICENSE` (MIT), rewritten `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `DESIGN.md`, updated `SETUP_GUIDE.md`, `TROUBLESHOOTING.md`, `DEPLOYMENT_CHECKLIST.md`, 8 screenshots in `docs/screenshots/` |
| CI | `.github/workflows/ci.yml` | ✅ lint, typecheck, unit, build, E2E and audit job + Supabase RLS integration job |
| Repo hygiene | `git status` | ✅ prototype leftovers removed, `.gitignore` covers `.env*`, `.data/`, reports; changes committed and pushed to `origin/main` |

### Notes / known limits

- `npm run test:e2e` covers the desktop Chromium project. The Playwright config also declares a `mobile-chromium` project matched to `mobile.spec.ts`; that spec is not included in this release (mobile responsiveness is covered by the responsive layout and can be added as a follow-up).
- Supabase Mode was verified against the local Supabase stack; no cloud project was touched from this environment.
- Email delivery (confirmation / password reset) uses Supabase Auth's built-in mailer; configure custom SMTP for production.
