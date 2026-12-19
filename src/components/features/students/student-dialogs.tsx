"use client";

import { Loader2, Pencil, Plus, Trash2, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CopyButton } from "@/components/ui/copy-button";
import { Dialog, DialogActions, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { useActionSubmit } from "@/components/ui/use-action";
import {
  attachGuardianAction,
  createStudentAction,
  deleteStudentAction,
  detachGuardianAction,
  updateStudentAction,
} from "@/lib/actions/students";
import type { CreateStudentResult, StudentView } from "@/lib/backend/types";
import { GRADE_LEVELS } from "@/lib/backend/types";
import { fullName } from "@/lib/format";

export interface ParentOption {
  id: string;
  name: string;
  email: string;
}

function GradeSelect({ defaultValue }: { defaultValue?: string }) {
  const options = GRADE_LEVELS.includes(defaultValue as (typeof GRADE_LEVELS)[number])
    ? [...GRADE_LEVELS]
    : defaultValue
      ? [defaultValue, ...GRADE_LEVELS]
      : [...GRADE_LEVELS];
  return (
    <Select id="gradeLevel" name="gradeLevel" defaultValue={defaultValue ?? "Grade 9"} required>
      {options.map((grade) => (
        <option key={grade} value={grade}>
          {grade}
        </option>
      ))}
    </Select>
  );
}

function CredentialsPanel({ data, onDone }: { data: CreateStudentResult; onDone: () => void }) {
  const name = fullName(data.student.firstName, data.student.lastName);
  return (
    <div>
      <div className="rounded-2xl border border-brand/25 bg-brand-soft/70 p-4">
        <p className="font-display text-lg font-semibold text-ink">{name} is enrolled</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">
          Share these sign-in details with the family. The temporary password is shown once — it isn&apos;t stored
          anywhere you can read it later.
        </p>
        <dl className="mt-4 space-y-3">
          <div className="rounded-xl border border-line bg-cream px-3.5 py-3">
            <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Student email</dt>
            <dd className="mt-0.5 break-all text-sm font-semibold text-ink">{data.student.email}</dd>
          </div>
          <div className="rounded-xl border border-line bg-cream px-3.5 py-3">
            <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Temporary password</dt>
            <dd className="mt-1 flex items-center justify-between gap-2">
              <code className="font-mono text-base font-bold tracking-wide text-ink">{data.tempPassword}</code>
              <CopyButton value={data.tempPassword} label="Copy password" />
            </dd>
          </div>
          {data.guardianTempPassword ? (
            <>
              <div className="rounded-xl border border-line bg-cream px-3.5 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Guardian account</dt>
                <dd className="mt-0.5 break-all text-sm font-semibold text-ink">
                  Created with a separate temporary password
                </dd>
              </div>
              <div className="rounded-xl border border-line bg-cream px-3.5 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Guardian temporary password</dt>
                <dd className="mt-1 flex items-center justify-between gap-2">
                  <code className="font-mono text-base font-bold tracking-wide text-ink">{data.guardianTempPassword}</code>
                  <CopyButton value={data.guardianTempPassword} label="Copy password" />
                </dd>
              </div>
            </>
          ) : null}
        </dl>
      </div>
      <DialogActions>
        <Button onClick={onDone}>Done</Button>
      </DialogActions>
    </div>
  );
}

function StudentCreateForm({ parents, onDone }: { parents: ParentOption[]; onDone: () => void }) {
  const { pending, error, result, submit } = useActionSubmit<CreateStudentResult>(createStudentAction);
  const [guardianMode, setGuardianMode] = useState<"none" | "existing" | "new">("none");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  if (result?.ok && result.data) {
    return <CredentialsPanel data={result.data} onDone={onDone} />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor="studentFirstName" required>
          <Input id="studentFirstName" name="firstName" required maxLength={80} />
        </Field>
        <Field label="Last name" htmlFor="studentLastName" required>
          <Input id="studentLastName" name="lastName" required maxLength={80} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Student email" htmlFor="studentEmail" hint="Used to sign in to the student portal." required>
          <Input id="studentEmail" name="email" type="email" required placeholder="student@school.org" />
        </Field>
        <Field label="Student number" htmlFor="studentNumber" hint="Leave blank to generate one automatically.">
          <Input id="studentNumber" name="studentNumber" maxLength={20} placeholder="e.g. S-2026-0142" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Grade level" htmlFor="gradeLevel" required>
          <GradeSelect />
        </Field>
        <Field label="Date of birth" htmlFor="studentDob">
          <Input id="studentDob" name="dateOfBirth" type="date" />
        </Field>
      </div>
      <Field label="Home address" htmlFor="studentAddress">
        <Textarea id="studentAddress" name="address" rows={2} maxLength={300} />
      </Field>

      <fieldset className="rounded-2xl border border-line bg-paper/60 p-4">
        <legend className="px-1 text-[13px] font-bold text-ink-soft">Parent or guardian</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ["none", "Add later"],
              ["existing", "Link existing parent"],
              ["new", "Create parent account"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition ${
                guardianMode === value ? "border-brand bg-brand-soft text-brand-dark" : "border-line bg-cream text-ink-soft"
              }`}
            >
              <input
                type="radio"
                name="guardianMode"
                value={value}
                checked={guardianMode === value}
                onChange={() => setGuardianMode(value)}
                className="accent-[var(--color-brand)]"
              />
              {label}
            </label>
          ))}
        </div>

        {guardianMode === "existing" ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Parent / guardian" htmlFor="parentId" required>
              <Select id="parentId" name="parentId" required defaultValue="">
                <option value="" disabled>
                  Choose a parent…
                </option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.email})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Relationship" htmlFor="relationshipExisting" hint="Optional — e.g. Mother, Uncle.">
              <Input id="relationshipExisting" name="relationship" maxLength={60} placeholder="Parent" />
            </Field>
          </div>
        ) : null}

        {guardianMode === "new" ? (
          <div className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Guardian first name" htmlFor="guardianFirstName" required>
                <Input id="guardianFirstName" name="guardianFirstName" maxLength={80} />
              </Field>
              <Field label="Guardian last name" htmlFor="guardianLastName" required>
                <Input id="guardianLastName" name="guardianLastName" maxLength={80} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Guardian email" htmlFor="guardianEmail" hint="They'll sign in with this address." required>
                <Input id="guardianEmail" name="guardianEmail" type="email" />
              </Field>
              <Field label="Relationship" htmlFor="relationshipNew" hint="Optional — e.g. Mother, Uncle.">
                <Input id="relationshipNew" name="relationship" maxLength={60} placeholder="Parent" />
              </Field>
            </div>
          </div>
        ) : null}
      </fieldset>

      {error ? <FormError message={error} /> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
          {pending ? "Enrolling…" : "Enroll student"}
        </Button>
      </DialogActions>
    </form>
  );
}

export function AddStudentButton({ parents }: { parents: ParentOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add student
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Enroll a student"
        description="Create the student record and sign-in account. A temporary password is generated for you to share."
        size="lg"
      >
        <StudentCreateForm parents={parents} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function StudentEditForm({ student, onDone }: { student: StudentView; onDone: () => void }) {
  const { pending, error, submit } = useActionSubmit(updateStudentAction, { close: onDone });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input type="hidden" name="id" value={student.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor={`edit-first-${student.id}`} required>
          <Input id={`edit-first-${student.id}`} name="firstName" defaultValue={student.firstName} required maxLength={80} />
        </Field>
        <Field label="Last name" htmlFor={`edit-last-${student.id}`} required>
          <Input id={`edit-last-${student.id}`} name="lastName" defaultValue={student.lastName} required maxLength={80} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Student number" htmlFor={`edit-number-${student.id}`} required>
          <Input id={`edit-number-${student.id}`} name="studentNumber" defaultValue={student.studentNumber} required maxLength={20} />
        </Field>
        <Field label="Grade level" htmlFor="gradeLevel" required>
          <Select id="gradeLevel" name="gradeLevel" defaultValue={student.gradeLevel} required>
            {(GRADE_LEVELS.includes(student.gradeLevel as (typeof GRADE_LEVELS)[number])
              ? [...GRADE_LEVELS]
              : [student.gradeLevel, ...GRADE_LEVELS]
            ).map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date of birth" htmlFor={`edit-dob-${student.id}`}>
          <Input id={`edit-dob-${student.id}`} name="dateOfBirth" type="date" defaultValue={student.dateOfBirth ?? ""} />
        </Field>
        <Field label="Email" htmlFor={`edit-email-${student.id}`} hint="Sign-in email can't be changed here.">
          <Input id={`edit-email-${student.id}`} defaultValue={student.email} disabled />
        </Field>
      </div>
      <Field label="Home address" htmlFor={`edit-address-${student.id}`}>
        <Textarea id={`edit-address-${student.id}`} name="address" rows={2} maxLength={300} defaultValue={student.address ?? ""} />
      </Field>
      {error ? <FormError message={error} /> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </DialogActions>
    </form>
  );
}

export function EditStudentButton({
  student,
  variant = "ghost",
  label,
}: {
  student: StudentView;
  variant?: "ghost" | "secondary";
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {label ? (
          <Button variant={variant} size="sm">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </Button>
        ) : (
          <Button variant="ghost" size="icon" aria-label={`Edit ${fullName(student.firstName, student.lastName)}`} title="Edit student">
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent title="Edit student" description="Update the student's record details." size="lg">
        <StudentEditForm student={student} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function DeleteStudentButton({
  id,
  name,
  redirectTo,
  label,
}: {
  id: string;
  name: string;
  redirectTo?: string;
  label?: string;
}) {
  const router = useRouter();
  const trigger = label ? (
    <Button variant="danger" size="sm">
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Button>
  ) : (
    <Button variant="ghost" size="icon" className="text-terracotta hover:bg-terracotta-soft hover:text-[#8f3a1d]" aria-label={`Remove ${name}`} title="Remove student">
      <Trash2 className="h-4 w-4" aria-hidden="true" />
    </Button>
  );

  return (
    <ConfirmDialog
      trigger={trigger}
      title={`Remove ${name}?`}
      description="This permanently deletes the student record, sign-in account, attendance history, fee records and class enrolments. This cannot be undone."
      confirmLabel="Remove student"
      onConfirm={async () => {
        const result = await deleteStudentAction(id);
        if (result.ok) {
          if (redirectTo) router.push(redirectTo);
          else router.refresh();
        }
        return result.ok ? { ok: true, message: result.message } : { ok: false, error: result.error };
      }}
    />
  );
}

export function StudentRowActions({
  student,
  canManage,
  detailHref,
}: {
  student: StudentView;
  canManage: boolean;
  detailHref: string;
}) {
  const name = fullName(student.firstName, student.lastName);
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Link
        href={detailHref}
        className="inline-flex h-8 items-center rounded-full px-3 text-[13px] font-semibold text-brand transition hover:bg-brand-soft"
      >
        View<span className="sr-only"> {name}</span>
      </Link>
      {canManage ? (
        <>
          <EditStudentButton student={student} />
          <DeleteStudentButton id={student.id} name={name} />
        </>
      ) : null}
    </div>
  );
}

export function AttachGuardianButton({ studentId, parents }: { studentId: string; parents: ParentOption[] }) {
  const [open, setOpen] = useState(false);
  const { pending, error, submit } = useActionSubmit(attachGuardianAction, { close: () => setOpen(false) });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm" disabled={parents.length === 0}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Link guardian
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Link a guardian"
        description="Connect an existing parent or guardian account to this student."
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="hidden" name="studentId" value={studentId} />
          <Field label="Parent or guardian" htmlFor="attachParentId" required>
            <Select id="attachParentId" name="parentId" required defaultValue="">
              <option value="" disabled>
                Choose a parent…
              </option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Relationship" htmlFor="attachRelationship" hint="Optional — e.g. Mother, Legal guardian.">
            <Input id="attachRelationship" name="relationship" maxLength={60} placeholder="Parent" />
          </Field>
          {error ? <FormError message={error} /> : null}
          <DialogActions>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {pending ? "Linking…" : "Link guardian"}
            </Button>
          </DialogActions>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DetachGuardianButton({
  studentId,
  parentId,
  name,
}: {
  studentId: string;
  parentId: string;
  name: string;
}) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="icon" className="h-8 w-8 text-terracotta hover:bg-terracotta-soft" aria-label={`Unlink ${name}`} title="Unlink guardian">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      }
      title={`Unlink ${name}?`}
      description="They will no longer see this student's attendance, assignments or fees. Their account stays active."
      confirmLabel="Unlink guardian"
      onConfirm={async () => {
        const result = await detachGuardianAction(studentId, parentId);
        if (result.ok) router.refresh();
        return result.ok ? { ok: true } : { ok: false, error: result.error };
      }}
    />
  );
}
