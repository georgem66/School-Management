"use client";

import Link from "next/link";

import { ArrowRight, Check } from "lucide-react";
import { useActionState, useState } from "react";
import { signupAction } from "@/lib/auth-actions";
import type { AuthFormState } from "@/lib/action-types";
import { slugify } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Field, FormError, Input } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { SubmitButton } from "@/components/ui/submit-button";

const INITIAL: AuthFormState = {};

const BENEFITS = ["Unlimited classes, students and staff", "Four role-based portals", "CSV exports and reports"];

export function SignupForm({ demoMode }: { demoMode: boolean }) {
  const [state, formAction] = useActionState(signupAction, INITIAL);
  const [schoolName, setSchoolName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [subdomainTouched, setSubdomainTouched] = useState(false);

  function onSchoolNameChange(value: string) {
    setSchoolName(value);
    if (!subdomainTouched) setSubdomain(slugify(value));
  }

  return (
    <div>
      <p className="eyebrow">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Free · MIT licensed
      </p>
      <h1 className="mt-3 font-display text-[2.15rem] font-semibold leading-tight tracking-tight text-ink">
        Bring your school online
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        Create your school&apos;s workspace and administrator account. It takes about a minute.
      </p>

      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5">
        {BENEFITS.map((item) => (
          <li key={item} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft">
            <Check className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>

      {demoMode ? (
        <Alert tone="info" className="mt-5">
          <strong className="font-semibold">Demo Mode:</strong> your school is created in a local file on this
          machine — no email confirmation and no database needed.
        </Alert>
      ) : null}

      <form action={formAction} className="mt-6 space-y-4" noValidate>
        <Field label="School name" htmlFor="schoolName" required>
          <Input
            id="schoolName"
            name="schoolName"
            placeholder="e.g. Riverside Elementary"
            autoComplete="organization"
            required
            maxLength={100}
            value={schoolName}
            onChange={(event) => onSchoolNameChange(event.target.value)}
          />
        </Field>
        <Field
          label="Workspace slug"
          htmlFor="subdomain"
          hint="Lowercase letters, numbers and hyphens. Identifies your school's workspace."
          required
        >
          <div className="flex items-center rounded-xl border border-line-strong bg-cream transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
            <span className="hidden select-none border-r border-line px-3 py-2.5 text-sm text-muted sm:inline">
              edumanage.app/
            </span>
            <input
              id="subdomain"
              name="subdomain"
              placeholder="riverside-elementary"
              required
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={32}
              value={subdomain}
              onChange={(event) => {
                setSubdomainTouched(true);
                setSubdomain(slugify(event.target.value));
              }}
              className="w-full rounded-xl bg-transparent px-3 py-2.5 text-[15px] text-ink placeholder:text-faint/80 focus:outline-none"
            />
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="firstName" required>
            <Input id="firstName" name="firstName" autoComplete="given-name" required maxLength={80} />
          </Field>
          <Field label="Last name" htmlFor="lastName" required>
            <Input id="lastName" name="lastName" autoComplete="family-name" required maxLength={80} />
          </Field>
        </div>
        <Field label="Work email" htmlFor="signupEmail" required>
          <Input
            id="signupEmail"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@school.org"
            required
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="signupPassword" hint="At least 8 characters." required>
            <PasswordInput
              id="signupPassword"
              name="password"
              autoComplete="new-password"
              placeholder="Create a password"
              required
            />
          </Field>
          <Field label="Confirm password" htmlFor="confirmPassword" required>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat it"
              required
            />
          </Field>
        </div>

        {state.error ? <FormError message={state.error} /> : null}
        {state.notice ? <Alert tone="success">{state.notice}</Alert> : null}

        <SubmitButton size="lg" className="w-full" pendingLabel="Creating your school…">
          Create school &amp; continue
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </SubmitButton>
        <p className="text-center text-xs leading-relaxed text-faint">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-brand">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-brand">
            Privacy Policy
          </Link>
          .
        </p>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand-dark">
          Sign in
        </Link>
      </p>
    </div>
  );
}
