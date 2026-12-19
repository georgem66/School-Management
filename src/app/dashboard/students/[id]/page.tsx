import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Mail,
  MapPin,
  Users,
  Wallet,
} from "lucide-react";
import {
  AttachGuardianButton,
  DeleteStudentButton,
  DetachGuardianButton,
  EditStudentButton,
  type ParentOption,
} from "@/components/features/students/student-dialogs";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AttendanceRing, FeeSplitBar } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { AssignmentBadge, AttendanceBadge, FeeStatusBadge } from "@/components/ui/status-badge";
import { summarizeFees } from "@/lib/analytics";
import { getRepo } from "@/lib/backend";
import type { StudentDetail } from "@/lib/backend/types";
import { requireSession } from "@/lib/auth";
import { isAppError } from "@/lib/errors";
import { formatCurrency, formatDate, formatPercent, fullName } from "@/lib/format";

export const metadata: Metadata = { title: "Student record" };

const BACK_LABEL = {
  admin: "Students",
  teacher: "Students",
  student: "My record",
  parent: "My children",
} as const;

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;
  const repo = getRepo(session);
  const isAdmin = session.role === "admin";
  const showFees = session.role !== "teacher";

  let detail: StudentDetail | null = null;
  try {
    detail = await repo.getStudent(id);
  } catch (error) {
    if (isAppError(error) && (error.status === 403 || error.status === 404)) notFound();
    throw error;
  }
  if (!detail) notFound();

  const { student, classes, fees, attendance, assignments } = detail;
  const name = fullName(student.firstName, student.lastName);
  const currency = session.schoolCurrency;
  const parentsRaw = isAdmin ? await repo.getPeople({ role: "parent" }) : [];
  const linkedIds = new Set(student.guardians.map((g) => g.id));
  const availableParents: ParentOption[] = parentsRaw
    .filter((p) => !linkedIds.has(p.id))
    .map((p) => ({ id: p.id, name: fullName(p.firstName, p.lastName), email: p.email }));
  const feeSummary = summarizeFees(
    fees.map((f) => ({ amount: f.amount, status: f.rawStatus, dueDate: f.dueDate }))
  );

  return (
    <div>
      <Link
        href="/dashboard/students"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {BACK_LABEL[session.role]}
      </Link>

      {/* Profile header */}
      <section className="surface mb-6 flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar firstName={student.firstName} lastName={student.lastName} seed={student.id} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[1.9rem] font-semibold leading-tight tracking-tight text-ink">{name}</h1>
              <Badge tone="brand">{student.gradeLevel}</Badge>
            </div>
            <p className="mt-1 break-all text-sm text-muted">{student.email}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <span className="font-semibold text-muted">Student no.</span>
                <span className="font-mono">{student.studentNumber}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                Enrolled {formatDate(student.createdAt)}
              </span>
            </div>
          </div>
        </div>
        {isAdmin ? (
          <div className="flex flex-wrap items-center gap-2">
            <EditStudentButton student={student} variant="secondary" label="Edit details" />
            <DeleteStudentButton id={student.id} name={name} label="Remove" redirectTo="/dashboard/students" />
          </div>
        ) : null}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Classes</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  {classes.length === 0 ? "No class placements yet." : `${classes.length} ${classes.length === 1 ? "class" : "classes"} this term`}
                </p>
              </div>
              <BookOpen className="h-5 w-5 text-brand" aria-hidden="true" />
            </CardHeader>
            <CardContent className="pt-4">
              {classes.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                  Not enrolled in any classes yet. An administrator can add this student to classes from the class
                  roster.
                </p>
              ) : (
                <ul className="divide-y divide-line/70">
                  {classes.map((cls) => (
                    <li key={cls.id}>
                      <Link
                        href={`/dashboard/classes/${cls.id}`}
                        className="-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-brand-mist/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{cls.name}</p>
                          <p className="truncate text-xs text-muted">
                            {cls.subject}
                            {cls.teacherName ? ` · ${cls.teacherName}` : " · No teacher assigned"}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-brand">Open →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Assignments</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  Work set across {classes.length === 1 ? "their class" : "their classes"}.
                </p>
              </div>
              <span className="rounded-full bg-paper-deep px-2.5 py-1 text-xs font-bold text-ink-soft">
                {assignments.length} total
              </span>
            </CardHeader>
            {assignments.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="No assignments yet"
                description="Assignments set for this student's classes will appear here."
              />
            ) : (
              <div className="mt-1 overflow-x-auto">
                <table className="data-table min-w-[560px]">
                  <thead>
                    <tr>
                      <th scope="col">Assignment</th>
                      <th scope="col">Class</th>
                      <th scope="col">Due</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.slice(0, 10).map((a) => (
                      <tr key={a.id}>
                        <td>
                          <p className="font-semibold text-ink">{a.title}</p>
                          <p className="text-xs text-muted">{a.totalPoints} points</p>
                        </td>
                        <td className="text-[13px]">{a.className}</td>
                        <td className="whitespace-nowrap text-[13px]">{formatDate(a.dueDate)}</td>
                        <td>
                          <AssignmentBadge status={a.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recent attendance</CardTitle>
                <p className="mt-1 text-sm text-muted">The last {attendance.recent.length || 10} recorded sessions.</p>
              </div>
            </CardHeader>
            {attendance.recent.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="No attendance recorded"
                description="Once a teacher takes the register for this student's class, it will show up here."
              />
            ) : (
              <div className="mt-1 overflow-x-auto">
                <table className="data-table min-w-[480px]">
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Class</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.recent.map((record) => (
                      <tr key={record.id}>
                        <td className="whitespace-nowrap font-medium text-ink">{formatDate(record.date + "T00:00:00Z")}</td>
                        <td>{record.className}</td>
                        <td>
                          <AttendanceBadge status={record.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Attendance</CardTitle>
                <p className="mt-1 text-sm text-muted">All-time record.</p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col items-center pt-3">
              <AttendanceRing rate={attendance.rate} size={132} />
              <dl className="mt-5 grid w-full grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-brand-soft/70 px-2 py-2.5">
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-brand-dark">Present</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold text-ink">{attendance.present}</dd>
                </div>
                <div className="rounded-xl bg-marigold-soft px-2 py-2.5">
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#7a5410]">Tardy</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold text-ink">{attendance.tardy}</dd>
                </div>
                <div className="rounded-xl bg-terracotta-soft px-2 py-2.5">
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#8f3a1d]">Absent</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold text-ink">{attendance.absent}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-muted">
                Based on {attendance.total} recorded {attendance.total === 1 ? "session" : "sessions"} · present + tardy count as attended
              </p>
            </CardContent>
          </Card>

          {showFees ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Fees</CardTitle>
                  <p className="mt-1 text-sm text-muted">Billed in {currency}.</p>
                </div>
                <Wallet className="h-5 w-5 text-brand" aria-hidden="true" />
              </CardHeader>
              <CardContent className="pt-4">
                {fees.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                    No fees have been assigned to this student.
                  </p>
                ) : (
                  <>
                    <FeeSplitBar summary={feeSummary} currency={currency} />
                    <ul className="mt-5 space-y-2.5">
                      {fees.map((fee) => (
                        <li
                          key={fee.id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-line/80 bg-paper/60 px-3.5 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink">{fee.title}</p>
                            <p className="mt-0.5 text-xs text-muted">Due {formatDate(fee.dueDate + "T00:00:00Z")}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-bold tabular-nums text-ink">{formatCurrency(fee.amount, currency)}</p>
                            <div className="mt-1">
                              <FeeStatusBadge status={fee.status} />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <Link
                  href="/dashboard/fees"
                  className="mt-4 inline-flex text-sm font-semibold text-brand hover:text-brand-dark"
                >
                  {isAdmin ? "Manage fees →" : "View all fees →"}
                </Link>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Profile &amp; family</CardTitle>
              {isAdmin ? <AttachGuardianButton studentId={student.id} parents={availableParents} /> : null}
            </CardHeader>
            <CardContent className="pt-4">
              <dl className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold text-muted">Email</dt>
                    <dd className="break-all text-ink-soft">{student.email}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold text-muted">Date of birth</dt>
                    <dd className="text-ink-soft">
                      {student.dateOfBirth ? formatDate(student.dateOfBirth + "T00:00:00Z") : "Not provided"}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold text-muted">Address</dt>
                    <dd className="whitespace-pre-line text-ink-soft">{student.address || "Not provided"}</dd>
                  </div>
                </div>
              </dl>

              <div className="mt-5 border-t border-line pt-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-muted">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Parents &amp; guardians
                </p>
                {student.guardians.length === 0 ? (
                  <Alert tone="info" className="mt-3">
                    No guardian is linked yet.
                    {isAdmin && parentsRaw.length === 0
                      ? " Add a parent account from the People page first, then link them here."
                      : isAdmin
                        ? " Use “Link guardian” to connect an existing parent account."
                        : ""}
                  </Alert>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {student.guardians.map((g) => (
                      <li
                        key={g.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-line/80 bg-paper/60 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{g.name}</p>
                          <p className="truncate text-xs text-muted">
                            {g.relationship ? `${g.relationship} · ` : ""}
                            {g.email}
                          </p>
                        </div>
                        {isAdmin ? <DetachGuardianButton studentId={student.id} parentId={g.id} name={g.name} /> : null}
                      </li>
                    ))}
                  </ul>
                )}
                {isAdmin && parentsRaw.length === 0 ? (
                  <Link
                    href="/dashboard/people"
                    className="mt-3 inline-flex text-sm font-semibold text-brand hover:text-brand-dark"
                  >
                    Add parent accounts in People →
                  </Link>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <p className="px-1 text-xs leading-relaxed text-muted">
            Attendance rate shown as <span className="font-semibold text-ink-soft">{formatPercent(attendance.rate)}</span>.{" "}
            {session.role === "teacher"
              ? "Fee information is handled by school administrators."
              : "Fee records are visible to administrators, the student and their linked guardians."}
          </p>
        </div>
      </div>
    </div>
  );
}
