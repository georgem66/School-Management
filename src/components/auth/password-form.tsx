"use client";

import { KeyRound } from "lucide-react";
import { useActionState } from "react";
import { changePasswordAction } from "@/lib/auth-actions";
import type { AuthFormState } from "@/lib/action-types";
import { Alert } from "@/components/ui/alert";
import { Field, FormError } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { SubmitButton } from "@/components/ui/submit-button";

const INITIAL: AuthFormState = {};

export function ChangePasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, INITIAL);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <Field label="Current password" htmlFor="currentPassword" required>
        <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" htmlFor="accountNewPassword" hint="At least 8 characters." required>
          <PasswordInput id="accountNewPassword" name="newPassword" autoComplete="new-password" required />
        </Field>
        <Field label="Confirm new password" htmlFor="accountConfirmPassword" required>
          <PasswordInput id="accountConfirmPassword" name="confirmPassword" autoComplete="new-password" required />
        </Field>
      </div>
      {state.error ? <FormError message={state.error} /> : null}
      {state.notice ? <Alert tone="success">{state.notice}</Alert> : null}
      <SubmitButton pendingLabel="Updating password…">
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        Update password
      </SubmitButton>
    </form>
  );
}
