# EduManage — Troubleshooting

Common problems and how to fix them.

## Setup & tooling

### `next: not found` or the install looks broken

Check `node --version` — it must be 20.9 or newer. Then remove the `node_modules` folder and `package-lock.json`, run `npm install`, and try again.

### Build fails while downloading fonts (offline / restricted network)

The app loads Fraunces and Manrope through `next/font/google`, which fetches fonts at build time. Build once with network access (fonts are then cached), or build in an environment that can reach `fonts.googleapis.com`.

### Playwright tests fail with "Executable doesn't exist"

Install the browser once:

```bash
npx playwright install chromium
```

### E2E fails with `config.webServer was not able to start`

Port **3100** is used by the Playwright web server (separate from the dev port 3000). Stop anything already listening on 3100, then re-run:

```bash
lsof -nP -iTCP:3100 -sTCP:LISTEN
npm run test:e2e
```

### `npm run test:e2e` leaves state behind

E2E runs against its own store (`.data/e2e-demo.json`) and recreates it at start-up; your Demo Mode data in `.data/demo-store.json` is untouched. Screenshots and traces for failures are written to `test-results/` and the HTML report to `playwright-report/` (both gitignored).

---

## Runtime mode

### The app shows Demo Mode even though I set Supabase variables

- Variables must be in `.env.local` (or the host's environment) and the dev/prod server must be **restarted** after editing.
- Both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` must be non-empty.
- `DEMO_MODE=true` (or `1` / `yes`) forces Demo Mode even when Supabase variables exist — remove it.
- On Vercel, set the variables for the correct environment (Production/Preview) and redeploy.

### I want Demo Mode on a machine that has Supabase variables

```env
DEMO_MODE=true
```

### Demo data looks stale or I want to start over

Stop the server and delete the store file `.data/demo-store.json`. It is re-seeded on the next request.

On Vercel the store lives in `/tmp/edumanage-demo.json` and resets on cold starts. Set `DEMO_DATA_FILE` to override the path.

---

## Supabase Mode

### Sign-in fails with "Invalid login credentials" for a seeded account

The seed data has not been applied to that database. Locally run `npm run db:reset`; on Supabase Cloud run `supabase/seed.sql` against the project. Seeded password is `demo1234`.

### Queries fail with `permission denied for table ...` or `infinite recursion detected in policy`

The migration was not applied (or an older schema is present). Apply `supabase/migrations/20260808000001_edumanage_schema.sql` and confirm RLS policies and helper functions exist:

```bash
npm run db:reset       # local
npm run test:db        # verifies RLS, auth, RPCs
```

### Admin can add a person but the account is not created

`SUPABASE_SERVICE_ROLE_KEY` is missing or wrong in `.env.local`. It is required server-side for creating/deleting member auth accounts. Never prefix it with `NEXT_PUBLIC_`.

### Signup says "Check your inbox" but no email arrives

Supabase's built-in email service is rate-limited and only delivers to project members. Check spam, or for local development disable **Authentication → Providers → Email → Confirm email** (or use Mailpit at <http://127.0.0.1:54324> with local Supabase). With confirmation disabled, signup creates the school immediately.

### Confirmation / reset links go to the wrong address

Set `NEXT_PUBLIC_SITE_URL` to your origin and add `${origin}/auth/confirm` to **Authentication → URL Configuration → Redirect URLs**.

### Signup fails with a subdomain error

Subdomains must be 3–32 characters of lowercase letters, digits and hyphens, start and end with a letter or digit, and be unique across schools. Pick another one.

### Local Supabase won't start

- Make sure Docker Desktop is running (`docker info`).
- Check ports 54321–54324 are free.
- First `supabase start` downloads images and can take several minutes.
- Restart the stack with `npm run db:stop`, `npm run db:start`, then `npm run db:reset`.

### `npm run test:db` reports skipped or fails immediately

It needs three env vars exported in the same shell: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Use the values from `supabase status -o env` (see [SETUP_GUIDE.md](SETUP_GUIDE.md) §3).

---

## UI & features

### A dashboard page redirects to `/dashboard?denied=1`

That page is not available for the signed-in role. For example, teachers and students cannot open **People**, **Reports** or **Settings**. Sign in as an admin to use them.

### A student/parent sees only one child or one record

That is expected: students see their own record and parents see only linked children. Other records return 404 by URL.

### CSV export downloads an empty or unexpected file

Exports are generated server-side from the caller's permitted scope (`/api/export/students`, `/api/export/fees`, `/api/export/attendance`). Check the filters on the page and that you are signed in with an authorised role.

### Styling looks unstyled after switching branches

Clear the Next.js cache (delete the `.next` folder) and restart `npm run dev`.

---

## Still stuck?

Open an issue with your runtime mode (Demo/Supabase), Node version, browser, the exact command you ran and the full error output.
