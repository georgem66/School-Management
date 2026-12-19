# Security Policy

## Supported versions

The `main` branch is the supported version of EduManage.

## Reporting a vulnerability

Please **do not** open a public issue for security problems. Report them privately through GitHub's [Report a vulnerability](https://github.com/georgem66/School-Management/security/advisories/new) form (Security → Advisories). Include:

- affected version/commit and runtime mode (Demo or Supabase),
- steps to reproduce or a proof of concept,
- impact and any suggested fix.

We aim to acknowledge reports within a few working days and to ship a fix or mitigation before public disclosure.

## Security model

EduManage is a multi-tenant SaaS. Defence is layered:

1. **Route guard** — `src/proxy.ts` protects every `/dashboard/*` request (signed demo session cookie in Demo Mode; Supabase session refresh in Supabase Mode) and redirects unauthenticated visitors to `/login`.
2. **Server-side authorisation** — `requireSession` / `requireRole` in `src/lib/auth.ts`; every server action and repository method checks the caller's role and school scope.
3. **Database RLS (Supabase Mode)** — Row Level Security is enabled on every table. Helper functions (`current_school_id()`, `is_admin()`, `is_class_teacher()`, `is_own_student()`, `is_parent_of()`, …) are `SECURITY DEFINER` with `SET search_path = ''`. Policies avoid recursive self-lookups on `profiles`. `anon` has no table access.
4. **RPC hardening** — `register_school(...)` and `get_school_stats()` are `SECURITY DEFINER` with `SET search_path = ''`; `get_school_stats()` takes no school argument and always scopes to the caller's school.
5. **Privilege-escalation guard** — a trigger prevents non-admins from changing `role` or `school_id` on their own profile.
6. **Auth** — Supabase Auth in production; Demo Mode uses scrypt password hashes and signed HttpOnly JWT cookies. Member accounts are created with random one-time temporary passwords via the server-only service-role key.
7. **Input validation** — Zod schemas validate every form/action input; CSV exports escape according to RFC 4180.
8. **Headers** — `next.config.ts` disables `X-Powered-By` and sets security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`).

### Demo Mode is an evaluation mode

Demo Mode stores data in a local JSON file (`.data/demo-store.json`, or `/tmp` on Vercel) and does not provide production-grade persistence, email delivery or password reset. Do not use Demo Mode for real student data. Set `DEMO_SESSION_SECRET` to a long random value if you expose Demo Mode beyond localhost.

## Hardening checklist for operators

- Set `NEXT_PUBLIC_SITE_URL` to your HTTPS origin.
- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only — never expose it with a `NEXT_PUBLIC_` prefix.
- Apply `supabase/migrations/*` to your Supabase project and confirm RLS is enabled on every table.
- Run `npm audit` and keep dependencies current.
- Follow [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) before going live.
