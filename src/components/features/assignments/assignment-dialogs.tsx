"use client";

import { CalendarPlus, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogActions, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { useActionSubmit } from "@/components/ui/use-action";
import {
  createAssignmentAction,
  deleteAssignmentAction,
  updateAssignmentAction,
} from "@/lib/actions/assignments";
import type { AssignmentView } from "@/lib/backend/types";
import { toDateTimeInput } from "@/lib/format";

export interface ClassChoice {
  id: string;
  name: string;
  gradeLevel: string;
}

function defaultDueInput(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 7);
  d.setUTCHours(23, 59, 0, 0);
  return toDateTimeInput(d);
}

function AssignmentFields({
  classes,
  defaults,
}: {
  classes: ClassChoice[];
  defaults?: {
    classId: string;
    title: string;
    description: string;
    dueDate: string;
    totalPoints: number;
  };
}) {
  return (
    <>
      <Field label="Class" htmlFor="assignment-class" required>
        <Select id="assignment-class" name="classId" defaultValue={defaults?.classId ?? classes[0]?.id ?? ""} required>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name} · {cls.gradeLevel}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Title" htmlFor="assignment-title" required>
        <Input
          id="assignment-title"
          name="title"
          defaultValue={defaults?.title}
          required
          maxLength={140}
          placeholder="e.g. Quadratic equations worksheet"
        />
      </Field>
      <Field label="Instructions" htmlFor="assignment-description" hint="Optional — what students need to do.">
        <Textarea
          id="assignment-description"
          name="description"
          rows={3}
          maxLength={2000}
          defaultValue={defaults?.description}
          placeholder="Complete questions 1–12 in chapter 4. Show your working."
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Due date & time" htmlFor="assignment-due" required>
          <Input
            id="assignment-due"
            name="dueDate"
            type="datetime-local"
            defaultValue={defaults?.dueDate ?? defaultDueInput()}
            required
          />
        </Field>
        <Field label="Total points" htmlFor="assignment-points" required>
          <Input
            id="assignment-points"
            name="totalPoints"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            step={1}
            defaultValue={defaults?.totalPoints ?? 100}
            required
          />
        </Field>
      </div>
    </>
  );
}

function CreateAssignmentForm({ classes, onDone }: { classes: ClassChoice[]; onDone: () => void }) {
  const { pending, error, submit } = useActionSubmit(createAssignmentAction, { close: onDone });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AssignmentFields classes={classes} />
      {error ? <FormError message={error} /> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CalendarPlus className="h-4 w-4" aria-hidden="true" />}
          {pending ? "Posting…" : "Post assignment"}
        </Button>
      </DialogActions>
    </form>
  );
}

export function CreateAssignmentButton({ classes }: { classes: ClassChoice[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={classes.length === 0}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New assignment
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Set an assignment"
        description="Choose the class, describe the work and set a deadline. Enrolled students see it straight away."
        size="lg"
      >
        <CreateAssignmentForm classes={classes} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function EditAssignmentForm({
  assignment,
  classes,
  onDone,
}: {
  assignment: AssignmentView;
  classes: ClassChoice[];
  onDone: () => void;
}) {
  const { pending, error, submit } = useActionSubmit(updateAssignmentAction, { close: onDone });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input type="hidden" name="id" value={assignment.id} />
      <AssignmentFields
        classes={classes}
        defaults={{
          classId: assignment.classId,
          title: assignment.title,
          description: assignment.description,
          dueDate: toDateTimeInput(assignment.dueDate),
          totalPoints: assignment.totalPoints,
        }}
      />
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

export function EditAssignmentButton({
  assignment,
  classes,
}: {
  assignment: AssignmentView;
  classes: ClassChoice[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Edit ${assignment.title}`} title="Edit assignment">
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent title="Edit assignment" description="Update the details, deadline or points." size="lg">
        <EditAssignmentForm assignment={assignment} classes={classes} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function DeleteAssignmentButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className="text-terracotta hover:bg-terracotta-soft hover:text-[#8f3a1d]"
          aria-label={`Delete ${title}`}
          title="Delete assignment"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      }
      title={`Delete “${title}”?`}
      description="This removes the assignment for every student in the class. This cannot be undone."
      confirmLabel="Delete assignment"
      onConfirm={async () => {
        const result = await deleteAssignmentAction(id);
        if (result.ok) router.refresh();
        return result.ok ? { ok: true, message: result.message } : { ok: false, error: result.error };
      }}
    />
  );
}
