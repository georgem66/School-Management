"use client";

import { Check, CircleDollarSign, Loader2, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogActions, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { useActionSubmit } from "@/components/ui/use-action";
import { createFeeAction, deleteFeeAction, setFeeStatusAction } from "@/lib/actions/fees";
import type { FeeView, StudentOption } from "@/lib/backend/types";
import { addDaysISO } from "@/lib/format";

function CreateFeeForm({
  students,
  currency,
  onDone,
}: {
  students: StudentOption[];
  currency: string;
  onDone: () => void;
}) {
  const { pending, error, submit } = useActionSubmit(createFeeAction, { close: onDone });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Student" htmlFor="fee-student" required>
        <Select id="fee-student" name="studentId" defaultValue="" required>
          <option value="" disabled>
            Choose a student…
          </option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.name} · {student.gradeLevel}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Fee title" htmlFor="fee-title" required>
        <Input id="fee-title" name="title" required maxLength={120} placeholder="e.g. Term 1 tuition" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Amount (${currency})`} htmlFor="fee-amount" required>
          <Input
            id="fee-amount"
            name="amount"
            type="number"
            inputMode="decimal"
            min={0.01}
            max={1000000}
            step={0.01}
            required
            placeholder="250.00"
          />
        </Field>
        <Field label="Due date" htmlFor="fee-due" required>
          <Input id="fee-due" name="dueDate" type="date" defaultValue={addDaysISO(14)} required />
        </Field>
      </div>
      {error ? <FormError message={error} /> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CircleDollarSign className="h-4 w-4" aria-hidden="true" />}
          {pending ? "Assigning…" : "Assign fee"}
        </Button>
      </DialogActions>
    </form>
  );
}

export function CreateFeeButton({ students, currency }: { students: StudentOption[]; currency: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={students.length === 0}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Assign fee
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Assign a fee"
        description={`Create a fee for one student. Amounts are in ${currency}.`}
        size="md"
      >
        {students.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
            Enroll a student first — fees are assigned per student.
          </p>
        ) : (
          <CreateFeeForm students={students} currency={currency} onDone={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

export function FeeRowActions({ fee }: { fee: FeeView }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const isPaid = fee.rawStatus === "paid";

  function toggleStatus() {
    setError(null);
    startTransition(async () => {
      const result = await setFeeStatusAction(fee.id, isPaid ? "pending" : "paid");
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center justify-end gap-1">
        <Button
          type="button"
          variant={isPaid ? "ghost" : "secondary"}
          size="sm"
          onClick={toggleStatus}
          disabled={pending}
          aria-label={isPaid ? `Mark ${fee.title} as pending` : `Mark ${fee.title} as paid`}
          title={isPaid ? "Mark as pending" : "Mark as paid"}
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : isPaid ? (
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isPaid ? "Mark pending" : "Mark paid"}
        </Button>
        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="text-terracotta hover:bg-terracotta-soft hover:text-[#8f3a1d]"
              aria-label={`Delete ${fee.title} for ${fee.studentName}`}
              title="Delete fee"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          }
          title={`Delete “${fee.title}”?`}
          description={`This permanently removes the ${fee.title} fee assigned to ${fee.studentName}. This cannot be undone.`}
          confirmLabel="Delete fee"
          onConfirm={async () => {
            const result = await deleteFeeAction(fee.id);
            if (result.ok) router.refresh();
            return result.ok ? { ok: true, message: result.message } : { ok: false, error: result.error };
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="max-w-[14rem] text-right text-xs text-terracotta">
          {error}
        </p>
      ) : null}
    </div>
  );
}
