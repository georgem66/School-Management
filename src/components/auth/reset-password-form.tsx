"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useActionState } from "react";
import { resetPasswordAction } from "@/lib/auth-actions";
import type { AuthFormState } from "@/lib/action-types";
import { Alert } from "@/components/ui/alert";
import { Field, FormError } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { SubmitButton } from "@/components/ui/submit-button";

const INITIAL: AuthFormState = {};

export function ResetPasswordForm({ demoMode }: { demoMode: boolean }) {
  const [state, formAction] = useActionState(resetPasswordAction, INITIAL);

  if (demoMode) {
    return (
      <div>
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-[2.05rem] font-semibold leading-tight tracking-tight text-ink">
          Choose a new password
        </h1>
        <Alert tone="info" className="mt-5">
          Password reset links are only issued when EduManage runs in Supabase Mode. In Demo Mode, sign in with a
          demo account and update your password from <strong>Account → Password</strong>.
        </Alert>
        <Link
          href="/login"
          className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-cream transition hover:bg-brand-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-[2.05rem] font-semibold leading-tight tracking-tight text-ink">
        Choose a new password
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        Pick something strong — at least 8 characters. You&apos;ll use it the next time you sign in.
      </p>

      <form action={formAction} className="mt-6 space-y-4" noValidate>
        <Field label="New password" htmlFor="newPassword">
          <PasswordInput id="newPassword" name="password" autoComplete="new-password" required />
        </Field>
        <Field label="Confirm new password" htmlFor="resetConfirmPassword">
          <PasswordInput id="resetConfirmPassword" name="confirmPassword" autoComplete="new-password" required />
        </Field>
        {state.error ? <FormError message={state.error} /> : null}
        <SubmitButton size="lg" className="w-full" pendingLabel="Updating password…">
          Update password
        </SubmitButton>
      </form>
    </div>
  );
}
