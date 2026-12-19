"use client";

import Link from "next/link";

import { ArrowLeft, KeyRound } from "lucide-react";
import { useActionState } from "react";
import { forgotPasswordAction } from "@/lib/auth-actions";
import type { AuthFormState } from "@/lib/action-types";
import { Alert } from "@/components/ui/alert";
import { Field, FormError, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";

const INITIAL: AuthFormState = {};

export function ForgotPasswordForm({ demoMode }: { demoMode: boolean }) {
  const [state, formAction] = useActionState(forgotPasswordAction, INITIAL);

  return (
    <div>
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
        <KeyRound className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-[2.05rem] font-semibold leading-tight tracking-tight text-ink">
        Reset your password
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        Tell us the email address on your account and we&apos;ll send a secure link to choose a new password.
      </p>

      {demoMode ? (
        <Alert tone="info" className="mt-5">
          Demo Mode does not send email. You can sign in with a demo account on the sign-in page, or change your
          password from the Account page after signing in.
        </Alert>
      ) : null}

      <form action={formAction} className="mt-6 space-y-4" noValidate>
        <Field label="Email address" htmlFor="forgotEmail">
          <Input id="forgotEmail" name="email" type="email" autoComplete="email" placeholder="you@school.org" required />
        </Field>
        {state.error ? <FormError message={state.error} /> : null}
        {state.notice ? <Alert tone="success">{state.notice}</Alert> : null}
        <SubmitButton size="lg" className="w-full" pendingLabel="Sending…">
          Send reset instructions
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand hover:text-brand-dark">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
