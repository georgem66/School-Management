import type { Metadata } from "next";
import { KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { ChangePasswordForm } from "@/components/auth/password-form";
import { ActionForm } from "@/components/ui/action-form";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { RoleBadge } from "@/components/ui/status-badge";
import { updateOwnNameAction } from "@/lib/actions/school";
import { ROLE_LABELS } from "@/lib/backend/types";
import { requireSession } from "@/lib/auth";
import { fullName } from "@/lib/format";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const session = await requireSession();
  const name = fullName(session.firstName, session.lastName);
  const isDemo = session.mode === "demo";

  return (
    <div>
      <PageHeader
        eyebrow="Your profile"
        title="Account & security"
        description="Update how your name appears across the school and manage your sign-in password."
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="surface p-5 sm:p-6" aria-labelledby="profile-heading">
            <div className="mb-5 flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
                <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 id="profile-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
                  Profile
                </h2>
                <p className="mt-0.5 text-sm text-muted">Your name appears on messages, activity and rosters.</p>
              </div>
            </div>
            <ActionForm action={updateOwnNameAction} submitLabel="Save profile" pendingLabel="Saving…" refresh>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="First name" htmlFor="account-first-name" required>
                  <Input id="account-first-name" name="firstName" defaultValue={session.firstName} required maxLength={80} autoComplete="given-name" />
                </Field>
                <Field label="Last name" htmlFor="account-last-name" required>
                  <Input id="account-last-name" name="lastName" defaultValue={session.lastName} required maxLength={80} autoComplete="family-name" />
                </Field>
              </div>
              <Field label="Email address" htmlFor="account-email" hint="Sign-in email changes are handled by your school administrator.">
                <Input id="account-email" defaultValue={session.email} disabled />
              </Field>
              <Field label="Role" htmlFor="account-role" hint="Roles are assigned by your school administrator.">
                <Input id="account-role" defaultValue={ROLE_LABELS[session.role]} disabled />
              </Field>
            </ActionForm>
          </section>

          <section className="surface p-5 sm:p-6" aria-labelledby="password-heading">
            <div className="mb-5 flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-marigold-soft text-[#7a5410]">
                <KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <h2 id="password-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
                  Password
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Confirm your current password, then choose a new one of at least 8 characters.
                </p>
              </div>
            </div>
            <ChangePasswordForm />
          </section>
        </div>

        <div className="space-y-5">
          <Card>
            <CardContent className="flex flex-col items-center pt-6 text-center">
              <Avatar firstName={session.firstName} lastName={session.lastName} size="lg" />
              <h2 className="mt-3 font-display text-xl font-semibold tracking-tight text-ink">{name}</h2>
              <p className="mt-0.5 break-all text-sm text-muted">{session.email}</p>
              <div className="mt-2">
                <RoleBadge role={session.role} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Session</CardTitle>
                <p className="mt-1 text-sm text-muted">Where you&apos;re signed in.</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm">
              <div>
                <p className="text-xs font-semibold text-muted">School</p>
                <p className="font-semibold text-ink-soft">{session.schoolName}</p>
                <p className="font-mono text-xs text-muted">/{session.schoolSubdomain}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted">Mode</p>
                <p className="text-ink-soft">{isDemo ? "Demo Mode — local file store" : "Supabase Mode — secured by RLS"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted">Currency</p>
                <p className="text-ink-soft">{session.schoolCurrency}</p>
              </div>
            </CardContent>
          </Card>

          <div className="flex items-start gap-2.5 rounded-2xl border border-brand/20 bg-brand-mist/70 px-4 py-3.5 text-[13px] leading-relaxed text-brand-dark">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              {isDemo
                ? "Demo Mode is for evaluation only. When you deploy EduManage for a real school, configure Supabase so data, passwords and access rules live in Postgres."
                : "Your session uses secure, HTTP-only cookies managed by Supabase Auth. Signing out clears them on this device."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
