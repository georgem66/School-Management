import type { Metadata } from "next";
import { Building2, Clock, Database, Globe, Palette } from "lucide-react";
import { ActionForm } from "@/components/ui/action-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { updateSchoolAction } from "@/lib/actions/school";
import { getRepo } from "@/lib/backend";
import { CURRENCIES } from "@/lib/backend/types";
import { requireRolePage } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "School settings" };

export default async function SettingsPage() {
  const session = await requireRolePage("admin");
  const repo = getRepo(session);
  const school = await repo.getSchool();
  const currencyOptions = CURRENCIES.some((c) => c.code === school.currency)
    ? CURRENCIES
    : [{ code: school.currency, label: school.currency }, ...CURRENCIES];
  const isDemo = session.mode === "demo";

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="School settings"
        description="Your school's identity, contact details and the currency used for fees. Changes apply across every portal immediately."
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="surface p-5 sm:p-6 lg:col-span-2" aria-labelledby="school-details-heading">
          <div className="mb-5 flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
              <Building2 className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div>
              <h2 id="school-details-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
                School profile
              </h2>
              <p className="mt-0.5 text-sm text-muted">Shown to staff, students and families across the app.</p>
            </div>
          </div>

          <ActionForm
            action={updateSchoolAction}
            submitLabel="Save school settings"
            pendingLabel="Saving…"
            refresh
          >
            <Field label="School name" htmlFor="school-name" required>
              <Input id="school-name" name="name" defaultValue={school.name} required maxLength={100} />
            </Field>
            <Field
              label="Workspace slug"
              htmlFor="school-subdomain"
              hint="Lowercase letters, numbers and hyphens (3–32 characters). Must be unique across EduManage."
              required
            >
              <Input
                id="school-subdomain"
                name="subdomain"
                defaultValue={school.subdomain}
                required
                minLength={3}
                maxLength={32}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="School email" htmlFor="school-email" hint="Optional — office or admin contact.">
                <Input id="school-email" name="email" type="email" defaultValue={school.email ?? ""} placeholder="office@school.org" />
              </Field>
              <Field label="Phone" htmlFor="school-phone" hint="Optional">
                <Input id="school-phone" name="phone" type="tel" defaultValue={school.phone ?? ""} maxLength={40} />
              </Field>
            </div>
            <Field label="Address" htmlFor="school-address" hint="Optional">
              <Textarea id="school-address" name="address" rows={2} defaultValue={school.address ?? ""} maxLength={300} />
            </Field>
            <Field label="Fee currency" htmlFor="school-currency" hint="Used to format fee amounts in every portal.">
              <Select id="school-currency" name="currency" defaultValue={school.currency}>
                {currencyOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
          </ActionForm>
        </section>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>At a glance</CardTitle>
                <p className="mt-1 text-sm text-muted">Reference details for your workspace.</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-sm">
              <div className="flex items-start gap-2.5">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-muted">Workspace slug</p>
                  <p className="break-all font-mono text-[13px] text-ink-soft">/{school.subdomain}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Palette className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-muted">Fee currency</p>
                  <p className="text-ink-soft">{school.currency}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-muted">Created</p>
                  <p className="text-ink-soft">{formatDate(school.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-muted">Account</p>
                  <p className="break-all text-ink-soft">{session.email}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Data &amp; storage</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  {isDemo ? "Demo Mode is active on this machine." : "Supabase Mode is active."}
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm leading-relaxed text-ink-soft">
              {isDemo ? (
                <>
                  <p>
                    Your school&apos;s data lives in a local file (<code className="font-mono text-xs">.data/demo-store.json</code>)
                    and is isolated from every other school created in Demo Mode.
                  </p>
                  <p>
                    Delete that file and restart the server to reset back to the seeded Maplewood Academy data. To run with a
                    real Postgres database, configure Supabase env vars and restart without{" "}
                    <code className="font-mono text-xs">DEMO_MODE</code>.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Your data is stored in Postgres with row-level security. Every profile is pinned to one school, and database
                    policies enforce role-based access on every table.
                  </p>
                  <p>Administrators can create accounts from People and Students. New accounts get a temporary password you share directly.</p>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
