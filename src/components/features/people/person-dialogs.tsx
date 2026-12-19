"use client";

import { Loader2, Plus, Trash2, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CopyButton } from "@/components/ui/copy-button";
import { Dialog, DialogActions, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { useActionSubmit } from "@/components/ui/use-action";
import { createPersonAction, deletePersonAction, type CreatePersonResult } from "@/lib/actions/people";
import { ROLE_LABELS } from "@/lib/backend/types";
import { fullName } from "@/lib/format";

function CreatePersonForm({ onDone }: { onDone: () => void }) {
  const { pending, error, result, submit } = useActionSubmit<CreatePersonResult>(createPersonAction);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  if (result?.ok && result.data) {
    const { person, tempPassword } = result.data;
    return (
      <div>
        <div className="rounded-2xl border border-brand/25 bg-brand-soft/70 p-4">
          <p className="font-display text-lg font-semibold text-ink">
            {fullName(person.firstName, person.lastName)} is ready
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            Share these sign-in details directly with them. The temporary password is shown once and isn&apos;t
            stored anywhere you can read it later.
          </p>
          <dl className="mt-4 space-y-3">
            <div className="rounded-xl border border-line bg-cream px-3.5 py-3">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Email</dt>
              <dd className="mt-0.5 break-all text-sm font-semibold text-ink">{person.email}</dd>
            </div>
            <div className="rounded-xl border border-line bg-cream px-3.5 py-3">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Temporary password</dt>
              <dd className="mt-1 flex items-center justify-between gap-2">
                <code className="font-mono text-base font-bold tracking-wide text-ink">{tempPassword}</code>
                <CopyButton value={tempPassword} label="Copy password" />
              </dd>
            </div>
          </dl>
        </div>
        <DialogActions>
          <Button onClick={onDone}>Done</Button>
        </DialogActions>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor="personFirstName" required>
          <Input id="personFirstName" name="firstName" required maxLength={80} />
        </Field>
        <Field label="Last name" htmlFor="personLastName" required>
          <Input id="personLastName" name="lastName" required maxLength={80} />
        </Field>
      </div>
      <Field label="Email address" htmlFor="personEmail" hint="They'll use this to sign in." required>
        <Input id="personEmail" name="email" type="email" required placeholder="name@school.org" />
      </Field>
      <Field label="Role" htmlFor="personRole" hint="Teachers can manage their own classes; parents see linked children; administrators see everything." required>
        <Select id="personRole" name="role" defaultValue="teacher" required>
          <option value="teacher">{ROLE_LABELS.teacher}</option>
          <option value="parent">{ROLE_LABELS.parent}</option>
          <option value="admin">{ROLE_LABELS.admin}</option>
        </Select>
      </Field>
      {error ? <FormError message={error} /> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
          {pending ? "Adding…" : "Add person"}
        </Button>
      </DialogActions>
    </form>
  );
}

export function AddPersonButton() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add person
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Add a person"
        description="Create a staff or parent account. A temporary password is generated for you to share."
        size="md"
      >
        <CreatePersonForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function DeletePersonButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className="text-terracotta hover:bg-terracotta-soft hover:text-[#8f3a1d]"
          aria-label={`Remove ${name}`}
          title="Remove person"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      }
      title={`Remove ${name}?`}
      description="This permanently deletes their sign-in account and profile. Classes they taught will become unassigned, and guardian links to their children will be removed."
      confirmLabel="Remove person"
      onConfirm={async () => {
        const result = await deletePersonAction(id);
        if (result.ok) router.refresh();
        return result.ok ? { ok: true, message: result.message } : { ok: false, error: result.error };
      }}
    />
  );
}
