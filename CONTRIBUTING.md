# Contributing to EduManage

Thanks for wanting to improve EduManage. This guide keeps contributions fast to review and safe to ship.

## Getting set up

```bash
git clone https://github.com/georgem66/School-Management.git
cd School-Management
npm install
npm run dev        # Demo Mode on http://localhost:3000 — no env needed
```

Before opening a pull request, run the same checks CI runs:

```bash
npm run verify     # lint → typecheck → unit tests → production build
npm run test:e2e   # Playwright E2E in Demo Mode (desktop Chromium)
```

If your change touches Supabase migrations, RLS, or the Supabase repository, also run the integration suite against a local stack:

```bash
npm run db:start
npm run db:reset
eval "$(supabase status -o env | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=' | sed 's/^/export /')"
NEXT_PUBLIC_SUPABASE_URL="$API_URL" \
NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON_KEY" \
SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" \
npm run test:db
```

## Project conventions

- **Two backends, one interface.** Every data operation is declared on `EduRepo` in `src/lib/backend/types.ts` and implemented twice: `src/lib/backend/demo/repo.ts` and `src/lib/backend/supabase/repo.ts`. A feature is not done until both implementations exist and enforce the same authorisation rules.
- **Authorisation is server-side.** UI hiding is never enough: server actions and repository methods check role and tenant scope; Supabase RLS enforces it again in the database.
- **Mutations go through server actions** in `src/lib/actions/*` (with Zod validation in `src/lib/validation.ts`) and `revalidatePath`. Pages read through the repository in server components.
- **No fabricated data.** Every stat, chart and list must come from the repository/analytics layer.
- **Design system first.** Use the primitives in `src/components/ui/*` and the tokens in `src/app/globals.css` (see [DESIGN.md](DESIGN.md)). Avoid one-off hex colours.
- **Accessibility.** Label every input, keep 44px touch targets, preserve visible focus rings and respect `prefers-reduced-motion`.
- **Tests for behaviour.** Pure logic belongs in `tests/unit`; role journeys and regressions belong in `tests/e2e`. Add or update tests with your change.

## Commit and pull-request flow

1. Fork the repo (or create a branch if you have write access): `git checkout -b feat/short-description`.
2. Keep commits focused; write imperative messages (`Add fee export filter`, `Fix student search pagination`).
3. Make sure `npm run verify` and `npm run test:e2e` pass.
4. Open a pull request describing **what changed and why**, with screenshots for UI changes.
5. Update documentation (`README.md`, `docs/`, `SETUP_GUIDE.md`, …) when behaviour, setup or configuration changes.

## Reporting bugs and proposing features

Open a GitHub issue with:

- What you expected vs what happened
- Steps to reproduce (Demo Mode steps are ideal)
- Your runtime mode (Demo or Supabase), Node version and browser

## Security

Please do **not** report vulnerabilities in public issues — see [SECURITY.md](SECURITY.md).

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
