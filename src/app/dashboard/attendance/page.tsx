import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ClipboardCheck, History } from "lucide-react";
import { AttendanceRegister } from "@/components/features/attendance/attendance-register";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { AttendanceBadge } from "@/components/ui/status-badge";
import { getRepo } from "@/lib/backend";
import type { AttendanceRecordView, AttendanceSheet } from "@/lib/backend/types";
import { requireSession } from "@/lib/auth";
import { isAppError } from "@/lib/errors";
import { formatDate, formatPercent, todayISO } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Attendance" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isDateString(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const COPY = {
  admin: {
    eyebrow: "Daily register",
    title: "Attendance",
    description: "Take the register for any class and review attendance history across the school.",
  },
  teacher: {
    eyebrow: "Daily register",
    title: "Attendance",
    description: "Take the register for your classes and review the sessions you've recorded.",
  },
  student: {
    eyebrow: "Student portal",
    title: "My attendance",
    description: "Every attendance record across your classes, newest first.",
  },
  parent: {
    eyebrow: "Family portal",
    title: "Attendance",
    description: "Attendance history for the children linked to your account, newest first.",
  },
} as const;

export default async function AttendancePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireSession();
  const sp = await searchParams;
  const repo = getRepo(session);
  const isStaff = session.role === "admin" || session.role === "teacher";
  const copy = COPY[session.role];

  const classes = await repo.getClasses();

  /* ── Staff: register ─────────────────────────────────────── */
  const requestedClassId = firstParam(sp.classId);
  const selectedClassId = classes.some((c) => c.id === requestedClassId)
    ? requestedClassId
    : (classes[0]?.id ?? "");
  const requestedDate = firstParam(sp.date);
  const selectedDate = isDateString(requestedDate) ? requestedDate : todayISO();

  let sheet: AttendanceSheet | null = null;
  let registerError: string | null = null;
  if (isStaff && selectedClassId) {
    try {
      sheet = await repo.getAttendanceSheet(selectedClassId, selectedDate);
    } catch (error) {
      if (isAppError(error) && error.status === 403) registerError = error.message;
      else throw error;
    }
  }

  /* ── History ─────────────────────────────────────────────── */
  const requestedHistoryClass = firstParam(sp.historyClass);
  const historyClassId = classes.some((c) => c.id === requestedHistoryClass) ? requestedHistoryClass : "";
  const records = await repo.listAttendance({
    classId: historyClassId || undefined,
    limit: 150,
  });

  const totals = records.reduce(
    (acc, r) => {
      acc.total += 1;
      acc[r.status] += 1;
      return acc;
    },
    { total: 0, present: 0, tardy: 0, absent: 0 }
  );
  const attended = totals.present + totals.tardy;
  const overallRate = totals.total ? (attended / totals.total) * 100 : 0;
  const hasHistoryFilter = Boolean(historyClassId);
  const registersHref = (classId: string, date: string) =>
    `/dashboard/attendance?${new URLSearchParams({ classId, date }).toString()}`;

  return (
    <div>
      <PageHeader eyebrow={copy.eyebrow} title={copy.title} description={copy.description} />

      {isStaff ? (
        classes.length === 0 ? (
          <div className="table-shell mb-6">
            <EmptyState
              icon={ClipboardCheck}
              title="No classes to take attendance for"
              description={
                session.role === "admin"
                  ? "Create a class and add students to its roster first. Then you'll be able to take the register here."
                  : "You aren't assigned to any classes yet. An administrator can assign classes to you."
              }
              action={
                session.role === "admin" ? (
                  <Link href="/dashboard/classes" className={buttonVariants({ variant: "primary", size: "sm" })}>
                    Go to Classes
                  </Link>
                ) : undefined
              }
            />
          </div>
        ) : (
          <section className="surface mb-6" aria-labelledby="register-heading">
            <div className="border-b border-line px-4 py-4 sm:px-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
                  <ClipboardCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 id="register-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
                    Take the register
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Pick a class and date, mark each student, then save. You can come back and update it any time.
                  </p>
                </div>
              </div>

              <form method="get" className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto] sm:items-end">
                <div>
                  <label htmlFor="register-class" className="field-label">
                    Class
                  </label>
                  <Select id="register-class" name="classId" defaultValue={selectedClassId}>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} · {cls.gradeLevel}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label htmlFor="register-date" className="field-label">
                    Date
                  </label>
                  <Input id="register-date" name="date" type="date" defaultValue={selectedDate} max="2100-12-31" min="2000-01-01" />
                </div>
                <button type="submit" className={buttonVariants({ variant: "ink" })}>
                  Load register
                </button>
              </form>
              {sheet ? (
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {sheet.className} · {formatDate(selectedDate + "T00:00:00Z")}
                  </span>
                  <Link
                    href={registersHref(selectedClassId, previousDay(selectedDate))}
                    className="font-semibold text-brand hover:underline"
                  >
                    ← Previous day
                  </Link>
                  {previousDay(selectedDate) !== todayISO() ? (
                    <Link href={registersHref(selectedClassId, todayISO())} className="font-semibold text-brand hover:underline">
                      Today
                    </Link>
                  ) : null}
                  <Link
                    href={registersHref(selectedClassId, nextDay(selectedDate))}
                    className="font-semibold text-brand hover:underline"
                  >
                    Next day →
                  </Link>
                </p>
              ) : null}
            </div>

            {registerError ? (
              <div className="p-4 sm:p-5">
                <Alert tone="warning">{registerError}</Alert>
              </div>
            ) : sheet && sheet.rows.length > 0 ? (
              <AttendanceRegister key={`${sheet.classId}:${sheet.date}`} sheet={sheet} />
            ) : (
              <EmptyState
                icon={ClipboardCheck}
                title="No students on this roster yet"
                description={`${sheet?.className ?? "This class"} doesn't have any students enrolled, so there's nobody to mark. An administrator can add students from the class page.`}
                action={
                  <Link href={`/dashboard/classes/${selectedClassId}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                    Open class
                  </Link>
                }
              />
            )}
          </section>
        )
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard label="Attendance rate" value={formatPercent(overallRate)} hint="Present + tardy count as attended" icon={ClipboardCheck} accent="brand" />
          <StatCard label="Present" value={totals.present} hint="Recorded sessions" icon={CalendarDays} accent="sage" />
          <StatCard label="Tardy" value={totals.tardy} hint="Arrived late" icon={CalendarDays} accent="marigold" />
          <StatCard label="Absent" value={totals.absent} hint="Missed sessions" icon={CalendarDays} accent="terracotta" />
        </div>
      )}

      <section className="surface" aria-labelledby="history-heading">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-5">
          <div>
            <h2 id="history-heading" className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-ink">
              <History className="h-5 w-5 text-brand" aria-hidden="true" />
              Attendance history
            </h2>
            <p className="mt-1 text-sm text-muted">
              {hasHistoryFilter ? "Filtered to one class. " : ""}
              Showing the {records.length === 1 ? "1 most recent record" : `${records.length} most recent records`}.
            </p>
          </div>
          {classes.length > 0 ? (
            <form method="get" className="flex items-end gap-2">
              {isStaff ? (
                <>
                  <input type="hidden" name="classId" value={selectedClassId} />
                  <input type="hidden" name="date" value={selectedDate} />
                </>
              ) : null}
              <div>
                <label htmlFor="history-class" className="field-label">
                  Class
                </label>
                <Select id="history-class" name="historyClass" defaultValue={historyClassId} className="min-w-44 py-2 text-sm">
                  <option value="">All classes</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </Select>
              </div>
              <button type="submit" className={buttonVariants({ variant: "secondary", size: "md" })}>
                Filter
              </button>
              {hasHistoryFilter ? (
                <Link
                  href={
                    isStaff
                      ? `/dashboard/attendance?${new URLSearchParams({ classId: selectedClassId, date: selectedDate }).toString()}`
                      : "/dashboard/attendance"
                  }
                  className={buttonVariants({ variant: "ghost", size: "md" })}
                >
                  Clear
                </Link>
              ) : null}
            </form>
          ) : null}
        </div>

        {records.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title={hasHistoryFilter ? "No records for this class yet" : "No attendance recorded yet"}
            description={
              isStaff
                ? "Take the register above and saved records will appear here."
                : "Once teachers start taking attendance for these classes, the records will show up here."
            }
            action={
              hasHistoryFilter ? (
                <Link href="/dashboard/attendance" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  Clear filter
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[560px]">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  {!isStaff || session.role === "admin" ? <th scope="col">Student</th> : null}
                  <th scope="col">Class</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record: AttendanceRecordView) => (
                  <tr key={record.id}>
                    <td className="whitespace-nowrap font-semibold text-ink">
                      {formatDate(record.date + "T00:00:00Z")}
                    </td>
                    {!isStaff || session.role === "admin" ? (
                      <td>
                        {isStaff ? (
                          <Link
                            href={`/dashboard/students/${record.studentId}`}
                            className="font-semibold text-brand hover:underline"
                          >
                            {record.studentName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink-soft">{record.studentName}</span>
                        )}
                      </td>
                    ) : null}
                    <td>
                      {isStaff ? (
                        <Link href={`/dashboard/classes/${record.classId}`} className="text-ink-soft hover:text-brand hover:underline">
                          {record.className}
                        </Link>
                      ) : (
                        <span className="text-ink-soft">{record.className}</span>
                      )}
                    </td>
                    <td>
                      <AttendanceBadge status={record.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function previousDay(date: string): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function nextDay(date: string): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
