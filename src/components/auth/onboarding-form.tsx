"use client";

import { ArrowRight, Building2 } from "lucide-react";
import { useActionState, useState } from "react";
import { onboardingAction } from "@/lib/auth-actions";
import type { AuthFormState } from "@/lib/action-types";
import { CURRENCIES } from "@/lib/backend/types";
import { slugify } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit-button";

const INITIAL: AuthFormState = {};

export function OnboardingForm({
  defaultSchoolName = "",
  defaultSubdomain = "",
  email,
}: {
  defaultSchoolName?: string;
  defaultSubdomain?: string;
  email: string;
}) {
  const [state, formAction] = useActionState(onboardingAction, INITIAL);
  const [schoolName, setSchoolName] = useState(defaultSchoolName);
  const [subdomain, setSubdomain] = useState(defaultSubdomain || slugify(defaultSchoolName));
  const [touched, setTouched] = useState(Boolean(defaultSubdomain));

  return (
    <div>
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
        <Building2 className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-[2.05rem] font-semibold leading-tight tracking-tight text-ink">
        Finish setting up your school
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        You&apos;re signed in as <strong className="font-semibold text-ink-soft">{email}</strong>. Add your school&apos;s
        details to open its workspace — you&apos;ll be its administrator.
      </p>

      <form action={formAction} className="mt-6 space-y-4" noValidate>
        <Field label="School name" htmlFor="onboardSchoolName" required>
          <Input
            id="onboardSchoolName"
            name="schoolName"
            required
            maxLength={100}
            value={schoolName}
            onChange={(event) => {
              setSchoolName(event.target.value);
              if (!touched) setSubdomain(slugify(event.target.value));
            }}
          />
        </Field>
        <Field label="Workspace slug" htmlFor="onboardSubdomain" required>
          <Input
            id="onboardSubdomain"
            name="subdomain"
            required
            autoCapitalize="none"
            spellCheck={false}
            maxLength={32}
            value={subdomain}
            onChange={(event) => {
              setTouched(true);
              setSubdomain(slugify(event.target.value));
            }}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="School email" htmlFor="schoolEmail" hint="Optional">
            <Input id="schoolEmail" name="schoolEmail" type="email" placeholder="office@school.org" />
          </Field>
          <Field label="Phone" htmlFor="phone" hint="Optional">
            <Input id="phone" name="phone" type="tel" placeholder="+1 555 0100" maxLength={40} />
          </Field>
        </div>
        <Field label="Address" htmlFor="address" hint="Optional">
          <Textarea id="address" name="address" rows={2} maxLength={300} />
        </Field>
        <Field label="Currency" htmlFor="currency" hint="Used for fees across the school.">
          <Select id="currency" name="currency" defaultValue="USD">
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>
        {state.error ? <FormError message={state.error} /> : null}
        {state.notice ? <Alert tone="success">{state.notice}</Alert> : null}
        <SubmitButton size="lg" className="w-full" pendingLabel="Setting up your school…">
          Open my school
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </SubmitButton>
      </form>
    </div>
  );
}
