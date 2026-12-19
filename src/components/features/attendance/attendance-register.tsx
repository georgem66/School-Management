"use client";

import { CheckCheck, Loader2, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormError, FormSuccess } from "@/components/ui/form";
import { useActionSubmit } from "@/components/ui/use-action";
import { saveAttendanceAction } from "@/lib/actions/classes";
import type { AttendanceSheet, AttendanceStatus } from "@/lib/backend/types";
import { ATTENDANCE_STATUSES } from "@/lib/backend/types";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  tardy: "Tardy",
  absent: "Absent",
};

const STATUS_ACTIVE: Record<AttendanceStatus, string> = {
  present: "border-brand bg-brand text-cream shadow-[0_6px_14px_-8px_rgb(21_94_82/0.9)]",
  tardy: "border-marigold bg-marigold text-ink",
  absent: "border-terracotta bg-terracotta text-white",
};

export function AttendanceRegister({ sheet }: { sheet: AttendanceSheet }) {
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus | null>>(() => {
    const initial: Record<string, AttendanceStatus | null> = {};
    for (const row of sheet.rows) initial[row.studentId] = row.status;
    return initial;
  });
  const { pending, error, result, submit, reset } = useActionSubmit(saveAttendanceAction);

  const counts = useMemo(() => {
    const c = { present: 0, tardy: 0, absent: 0, unmarked: 0 };
    for (const row of sheet.rows) {
      const status = statuses[row.studentId];
      if (status) c[status] += 1;
      else c.unmarked += 1;
    }
    return c;
  }, [sheet.rows, statuses]);

  function markAll(status: AttendanceStatus) {
    reset();
    const next: Record<string, AttendanceStatus | null> = {};
    for (const row of sheet.rows) next[row.studentId] = status;
    setStatuses(next);
  }

  function setStatus(studentId: string, status: AttendanceStatus) {
    reset();
    setStatuses((current) => ({ ...current, [studentId]: status }));
  }

  function handleSave() {
    const records = sheet.rows
      .map((row) => ({ studentId: row.studentId, status: statuses[row.studentId] }))
      .filter((entry): entry is { studentId: string; status: AttendanceStatus } => entry.status !== null);
    const fd = new FormData();
    fd.set("classId", sheet.classId);
    fd.set("date", sheet.date);
    fd.set("recordsJson", JSON.stringify(records));
    submit(fd);
  }

  const alreadyRecorded = sheet.rows.filter((row) => row.status !== null).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" /> {counts.present} present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-marigold" aria-hidden="true" /> {counts.tardy} tardy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-terracotta" aria-hidden="true" /> {counts.absent} absent
          </span>
          {counts.unmarked > 0 ? <span>{counts.unmarked} not marked</span> : null}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => markAll("present")}
          disabled={pending || sheet.rows.length === 0}
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Mark all present
        </Button>
      </div>

      <ul className="divide-y divide-line/70">
        {sheet.rows.map((row) => {
          const current = statuses[row.studentId];
          const [first = "", ...rest] = row.name.split(" ");
          return (
            <li key={row.studentId} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar firstName={first} lastName={rest.join(" ")} size="sm" seed={row.studentId} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">{row.name}</p>
                  <p className="truncate font-mono text-[11px] text-muted">{row.studentNumber}</p>
                </div>
              </div>
              <div
                role="group"
                aria-label={`Attendance for ${row.name}`}
                className="inline-grid grid-cols-3 gap-1 rounded-xl bg-paper-deep/70 p-1"
              >
                {ATTENDANCE_STATUSES.map((status) => {
                  const active = current === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatus(row.studentId, status)}
                      className={cn(
                        "h-9 min-w-[4.6rem] rounded-lg border px-3 text-[13px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? STATUS_ACTIVE[status]
                          : "border-transparent bg-cream text-ink-soft hover:border-line-strong hover:text-ink"
                      )}
                    >
                      {STATUS_LABELS[status]}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="space-y-3 border-t border-line px-4 py-4 sm:px-5">
        {error ? <FormError message={error} /> : null}
        {result?.ok && result.message ? <FormSuccess message={result.message} /> : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            {alreadyRecorded > 0
              ? `${alreadyRecorded} ${alreadyRecorded === 1 ? "student has" : "students have"} attendance saved for this date. Saving updates those records.`
              : "No attendance saved for this date yet."}
          </p>
          <Button type="button" onClick={handleSave} disabled={pending || sheet.rows.length === 0 || counts.unmarked === sheet.rows.length}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            {pending ? "Saving…" : "Save register"}
          </Button>
        </div>
        {counts.unmarked > 0 && counts.unmarked < sheet.rows.length ? (
          <p className="text-xs text-muted">
            {counts.unmarked} {counts.unmarked === 1 ? "student is" : "students are"} unmarked and will be left unchanged.
          </p>
        ) : null}
      </div>
    </div>
  );
}
