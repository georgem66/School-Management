"use client";

import Link from "next/link";

import { ArrowRight, GraduationCap, Sparkles } from "lucide-react";
import { useActionState, useState } from "react";
import { loginAction } from "@/lib/auth-actions";
import type { AuthFormState } from "@/lib/action-types";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, ROLE_LABELS } from "@/lib/backend/types";
import { Alert } from "@/components/ui/alert";
import { Field, FormError, Input } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/utils";

const INITIAL: AuthFormState = {};

export function LoginForm({
  demoMode,
  redirectTo,
  initialError,
}: {
  demoMode: boolean;
  redirectTo: string;
  initialError?: string;
}) {
  const [state, formAction] = useActionState(loginAction, INITIAL);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [activeDemo, setActiveDemo] = useState<string | null>(null);

  function fillDemo(accountEmail: string) {
    setEmail(accountEmail);
    setPassword(DEMO_PASSWORD);
    setActiveDemo(accountEmail);
  }

  return (
    <div>
      <p className="eyebrow">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        Welcome back
      </p>
      <h1 className="mt-3 font-display text-[2.15rem] font-semibold leading-tight tracking-tight text-ink">
        Sign in to EduManage
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        Enter your school account details to pick up where you left off.
      </p>

      {initialError ? (
        <Alert tone="warning" className="mt-5">
          {initialError}
        </Alert>
      ) : null}

      {demoMode ? (
        <div className="mt-6 rounded-2xl border border-marigold/40 bg-marigold-soft/70 p-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-marigold/25 text-[#7a5410]">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Explore the live demo</p>
              <p className="text-xs text-[#7a5410]">
                Pick a role to fill the form. Every demo account uses <code className="font-mono font-bold">{DEMO_PASSWORD}</code>.
              </p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                data-testid={`demo-account-${account.role}`}
                onClick={() => fillDemo(account.email)}
                aria-pressed={activeDemo === account.email}
                className={cn(
                  "rounded-xl border bg-cream px-3 py-2.5 text-left transition hover:border-brand/50 hover:shadow-[var(--shadow-card)] focus-visible:outline-2 focus-visible:outline-brand",
                  activeDemo === account.email ? "border-brand ring-2 ring-brand/20" : "border-line"
                )}
              >
                <span className="block text-[13px] font-bold leading-tight text-ink">{ROLE_LABELS[account.role]}</span>
                <span className="mt-0.5 block truncate text-[11px] leading-tight text-muted">{account.name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <form action={formAction} className="mt-6 space-y-4" noValidate>
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <Field label="Email address" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@school.org"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Your password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <div className="flex items-center justify-between gap-3">
          <Link href="/forgot-password" className="text-sm font-semibold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand-dark">
            Forgot password?
          </Link>
        </div>
        {state.error ? <FormError message={state.error} /> : null}
        <SubmitButton size="lg" className="w-full" pendingLabel="Signing in…">
          Sign in
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        New school?{" "}
        <Link href="/signup" className="font-semibold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand-dark">
          Create your school free
        </Link>
      </p>
    </div>
  );
}
