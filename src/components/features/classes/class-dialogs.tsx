"use client";

import { CalendarPlus, Loader2, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogActions, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { useActionSubmit } from "@/components/ui/use-action";
import {
  createClassAction,
  deleteClassAction,
  setClassStudentsAction,
  updateClassAction,
} from "@/lib/actions/classes";
import type { ClassScheduleSlot, ClassView, StudentOption } from "@/lib/backend/types";
import { GRADE_LEVELS, SCHEDULE_DAYS } from "@/lib/backend/types";

export interface TeacherOption {
  id: string;
  name: string;
}

function GradeOptions({ current }: { current?: string }) {
  const list = current
    ? GRADE_LEVELS.includes(current as (typeof GRADE_LEVELS)[number])
      ? [...GRADE_LEVELS]
      : [current, ...GRADE_LEVELS]
    : [...GRADE_LEVELS];
  return (
    <>
      {list.map((grade) => (
        <option key={grade} value={grade}>
          {grade}
        </option>
      ))}
    </>
  );
}

function ScheduleEditor({ initial }: { initial?: ClassScheduleSlot[] }) {
  const [slots, setSlots] = useState<ClassScheduleSlot[]>(initial ?? []);

  function update(index: number, patch: Partial<ClassScheduleSlot>) {
    setSlots((current) => current.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)));
  }

  return (
    <div>
      <input type="hidden" name="scheduleJson" value={JSON.stringify(slots)} />
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="field-label mb-0">Weekly schedule</p>
          <p className="field-hint mt-1">Optional — add the days and times this class meets.</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setSlots((current) => [...current, { day: "Mon", start: "09:00", end: "10:00" }])}
          disabled={slots.length >= 20}
        >
          <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
          Add slot
        </Button>
      </div>
      {slots.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-line-strong px-3.5 py-3 text-center text-[13px] text-muted">
          No schedule slots yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {slots.map((slot, index) => (
            <li key={index} className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2">
              <Select
                aria-label={`Day for slot ${index + 1}`}
                value={slot.day}
                onChange={(event) => update(index, { day: event.target.value })}
                className="py-2 text-sm"
              >
                {SCHEDULE_DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </Select>
              <Input
                type="time"
                aria-label={`Start time for slot ${index + 1}`}
                value={slot.start}
                onChange={(event) => update(index, { start: event.target.value })}
                className="py-2 text-sm"
                required
              />
              <Input
                type="time"
                aria-label={`End time for slot ${index + 1}`}
                value={slot.end}
                onChange={(event) => update(index, { end: event.target.value })}
                className="py-2 text-sm"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-terracotta hover:bg-terracotta-soft"
                aria-label={`Remove slot ${index + 1}`}
                onClick={() => setSlots((current) => current.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ClassFields({
  teachers,
  defaults,
}: {
  teachers: TeacherOption[];
  defaults?: {
    name: string;
    subject: string;
    gradeLevel: string;
    room: string;
    teacherId: string;
    schedule: ClassScheduleSlot[];
  };
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Class name" htmlFor="class-name" required>
          <Input id="class-name" name="name" defaultValue={defaults?.name} required maxLength={100} placeholder="e.g. Algebra II" />
        </Field>
        <Field label="Subject" htmlFor="class-subject" required>
          <Input id="class-subject" name="subject" defaultValue={defaults?.subject} required maxLength={80} placeholder="e.g. Mathematics" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Grade level" htmlFor="class-grade" required>
          <Select id="class-grade" name="gradeLevel" defaultValue={defaults?.gradeLevel ?? "Grade 9"} required>
            <GradeOptions current={defaults?.gradeLevel} />
          </Select>
        </Field>
        <Field label="Room" htmlFor="class-room" hint="Optional — e.g. Lab 2, Room 114.">
          <Input id="class-room" name="room" defaultValue={defaults?.room} maxLength={40} />
        </Field>
      </div>
      <Field label="Teacher" htmlFor="class-teacher" hint="You can assign or change this later.">
        <Select id="class-teacher" name="teacherId" defaultValue={defaults?.teacherId ?? ""}>
          <option value="">No teacher assigned yet</option>
          {teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.name}
            </option>
          ))}
        </Select>
      </Field>
      <ScheduleEditor initial={defaults?.schedule} />
    </>
  );
}

function CreateClassForm({ teachers, onDone }: { teachers: TeacherOption[]; onDone: () => void }) {
  const { pending, error, submit } = useActionSubmit(createClassAction, { close: onDone });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ClassFields teachers={teachers} />
      {error ? <FormError message={error} /> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          {pending ? "Creating…" : "Create class"}
        </Button>
      </DialogActions>
    </form>
  );
}

export function CreateClassButton({ teachers }: { teachers: TeacherOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New class
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Create a class"
        description="Set up the subject, grade, teacher and weekly meeting times."
        size="lg"
      >
        <CreateClassForm teachers={teachers} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function EditClassForm({
  cls,
  teachers,
  onDone,
}: {
  cls: ClassView;
  teachers: TeacherOption[];
  onDone: () => void;
}) {
  const { pending, error, submit } = useActionSubmit(updateClassAction, { close: onDone });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input type="hidden" name="id" value={cls.id} />
      <ClassFields
        teachers={teachers}
        defaults={{
          name: cls.name,
          subject: cls.subject,
          gradeLevel: cls.gradeLevel,
          room: cls.room ?? "",
          teacherId: cls.teacherId ?? "",
          schedule: cls.schedule,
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

export function EditClassButton({
  cls,
  teachers,
  variant = "secondary",
  label = "Edit class",
}: {
  cls: ClassView;
  teachers: TeacherOption[];
  variant?: "secondary" | "ghost";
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
          <Button variant="ghost" size="icon" aria-label={`Edit ${cls.name}`}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent title="Edit class" description="Update details, teacher assignment and schedule." size="lg">
        <EditClassForm cls={cls} teachers={teachers} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function DeleteClassButton({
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
    <Button variant="ghost" size="icon" className="text-terracotta hover:bg-terracotta-soft" aria-label={`Delete ${name}`}>
      <Trash2 className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
  return (
    <ConfirmDialog
      trigger={trigger}
      title={`Delete ${name}?`}
      description="This removes the class, its roster enrolments, assignments and attendance records for this class. Student and staff accounts are not affected. This cannot be undone."
      confirmLabel="Delete class"
      onConfirm={async () => {
        const result = await deleteClassAction(id);
        if (result.ok) {
          if (redirectTo) router.push(redirectTo);
          else router.refresh();
        }
        return result.ok ? { ok: true, message: result.message } : { ok: false, error: result.error };
      }}
    />
  );
}

function RosterForm({
  classId,
  className,
  allStudents,
  enrolledIds,
  onDone,
}: {
  classId: string;
  className: string;
  allStudents: StudentOption[];
  enrolledIds: string[];
  onDone: () => void;
}) {
  const { pending, error, submit } = useActionSubmit(setClassStudentsAction, { close: onDone });
  const [selected, setSelected] = useState<Set<string>>(() => new Set(enrolledIds));
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allStudents;
    return allStudents.filter((s) => `${s.name} ${s.gradeLevel} ${s.email}`.toLowerCase().includes(q));
  }, [allStudents, query]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectVisible() {
    setSelected((current) => {
      const next = new Set(current);
      for (const student of visible) next.add(student.id);
      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData();
    fd.set("classId", classId);
    for (const id of selected) fd.append("studentIds", id);
    submit(fd);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          aria-label="Search students"
          placeholder="Search students by name, grade or email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="md" onClick={selectVisible} disabled={visible.length === 0}>
            Select shown
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={() => setSelected(new Set())} disabled={selected.size === 0}>
            Clear
          </Button>
        </div>
      </div>

      {allStudents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
          No students exist yet.{" "}
          <Link href="/dashboard/students" className="font-semibold text-brand hover:underline">
            Enroll a student first
          </Link>
          .
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
          No students match “{query}”.
        </p>
      ) : (
        <ul className="thin-scroll max-h-80 space-y-1.5 overflow-y-auto rounded-xl border border-line bg-paper/50 p-2">
          {visible.map((student) => {
            const checked = selected.has(student.id);
            const [first = "", ...rest] = student.name.split(" ");
            return (
              <li key={student.id}>
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition ${
                    checked ? "border-brand/40 bg-brand-mist" : "border-transparent bg-cream hover:border-line-strong"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="studentIds"
                    value={student.id}
                    checked={checked}
                    onChange={() => toggle(student.id)}
                    className="h-4 w-4 accent-[var(--color-brand)]"
                  />
                  <Avatar firstName={first} lastName={rest.join(" ")} size="sm" seed={student.id} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{student.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {student.gradeLevel} · {student.email}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}

      {error ? <FormError message={error} /> : null}
      <DialogActions className="justify-between">
        <p className="text-xs font-semibold text-muted">
          {selected.size} {selected.size === 1 ? "student" : "students"} selected for {className}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onDone} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {pending ? "Saving…" : "Save roster"}
          </Button>
        </div>
      </DialogActions>
    </form>
  );
}

export function ManageRosterButton({
  classId,
  className,
  allStudents,
  enrolledIds,
}: {
  classId: string;
  className: string;
  allStudents: StudentOption[];
  enrolledIds: string[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Manage roster
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Manage roster"
        description={`Choose which students are enrolled in ${className}.`}
        size="lg"
      >
        <RosterForm
          classId={classId}
          className={className}
          allStudents={allStudents}
          enrolledIds={enrolledIds}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
