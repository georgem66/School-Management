import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Clock, MapPin, UserRound, Users } from "lucide-react";
import {
  DeleteClassButton,
  EditClassButton,
  ManageRosterButton,
  type TeacherOption,
} from "@/components/features/classes/class-dialogs";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AssignmentBadge } from "@/components/ui/status-badge";
import { getRepo } from "@/lib/backend";
import type { ClassDetail } from "@/lib/backend/types";
import { requireSession } from "@/lib/auth";
import { isAppError } from "@/lib/errors";
import { formatDate, formatSchedule, fullName } from "@/lib/format";

export const metadata: Metadata = { title: "Class" };

export default async function ClassDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;
  const repo = getRepo(session);

  let detail: ClassDetail | null = null;
  try {
    detail = await repo.getClass(id);
  } catch (error) {
    if (isAppError(error) && (error.status === 403 || error.status === 404)) notFound();
    throw error;
  }
  if (!detail) notFound();

  const { class: cls, students, assignments } = detail;
  const isAdmin = session.role === "admin";
  const isStaff = session.role === "admin" || session.role === "teacher";
  const canManage = isAdmin || (session.role === "teacher" && cls.teacherId === session.id);

  const [teachersRaw, allStudents] = isAdmin
    ? await Promise.all([repo.getPeople({ role: "teacher" }), repo.getStudentOptions()])
    : [[], []];

  const teachers: TeacherOption[] = teachersRaw.map((t) => ({
    id: t.id,
    name: fullName(t.firstName, t.lastName),
  }));

  const upcoming = assignments.filter((a) => a.status === "upcoming");
  const past = assignments.filter((a) => a.status === "overdue");

  return (
    <div>
      <Link
        href="/dashboard/classes"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {session.role === "teacher" ? "My classes" : session.role === "admin" ? "Classes" : "Back to classes"}
      </Link>

      <section className="surface mb-6 flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">{cls.subject}</p>
            <Badge tone="neutral">{cls.gradeLevel}</Badge>
          </div>
          <h1 className="mt-2 font-display text-[2rem] font-semibold leading-tight tracking-tight text-ink">
            {cls.name}
          </h1>
          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
            <div className="inline-flex items-center gap-2">
              <UserRound className="h-4 w-4 text-muted" aria-hidden="true" />
              <dt className="sr-only">Teacher</dt>
              <dd>{cls.teacherName ?? "No teacher assigned"}</dd>
            </div>
            <div className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted" aria-hidden="true" />
              <dt className="sr-only">Schedule</dt>
              <dd>{formatSchedule(cls.schedule)}</dd>
            </div>
            {cls.room ? (
              <div className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted" aria-hidden="true" />
                <dt className="sr-only">Room</dt>
                <dd>{cls.room}</dd>
              </div>
            ) : null}
          </dl>
          <p className="mt-3 text-xs text-muted">Created {formatDate(cls.createdAt)}</p>
        </div>

        {isAdmin ? (
          <div className="flex flex-wrap items-center gap-2">
            <EditClassButton cls={cls} teachers={teachers} />
            <DeleteClassButton id={cls.id} name={cls.name} label="Delete" redirectTo="/dashboard/classes" />
          </div>
        ) : null}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Assignments</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  {assignments.length === 0
                    ? "No work has been set for this class yet."
                    : `${upcoming.length} upcoming · ${past.length} past due`}
                </p>
              </div>
              <Link
                href="/dashboard/assignments"
                className="text-sm font-semibold text-brand hover:text-brand-dark"
              >
                All assignments →
              </Link>
            </CardHeader>
            {assignments.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No assignments yet"
                description={
                  canManage
                    ? "Set the first assignment from the Assignments page — it will appear here and in students' portals."
                    : "When a teacher sets work for this class, it will show up here."
                }
                action={
                  canManage ? (
                    <Link href="/dashboard/assignments" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                      Go to Assignments
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <div className="mt-1 overflow-x-auto">
                <table className="data-table min-w-[540px]">
                  <thead>
                    <tr>
                      <th scope="col">Assignment</th>
                      <th scope="col">Due</th>
                      <th scope="col">Points</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map((assignment) => (
                      <tr key={assignment.id}>
                        <td>
                          <p className="font-bold text-ink">{assignment.title}</p>
                          {assignment.description ? (
                            <p className="mt-0.5 line-clamp-1 text-xs text-muted">{assignment.description}</p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap text-[13px]">{formatDate(assignment.dueDate)}</td>
                        <td className="tabular-nums text-[13px]">{assignment.totalPoints}</td>
                        <td>
                          <AssignmentBadge status={assignment.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          {isStaff ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Roster</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    {students.length} {students.length === 1 ? "student" : "students"} enrolled
                  </p>
                </div>
                {isAdmin ? (
                  <ManageRosterButton
                    classId={cls.id}
                    className={cls.name}
                    allStudents={allStudents}
                    enrolledIds={students.map((s) => s.id)}
                  />
                ) : (
                  <Users className="h-5 w-5 text-brand" aria-hidden="true" />
                )}
              </CardHeader>
              <CardContent className="pt-4">
                {students.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                    No students are enrolled in this class yet.
                    {isAdmin
                      ? " Use “Manage roster” to add students."
                      : " An administrator can add students to the roster."}
                  </div>
                ) : (
                  <ul className="divide-y divide-line/70">
                    {students.map((student) => {
                      const [first = "", ...rest] = student.name.split(" ");
                      return (
                        <li key={student.id}>
                          <Link
                            href={`/dashboard/students/${student.id}`}
                            className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-brand-mist/60"
                          >
                            <Avatar firstName={first} lastName={rest.join(" ")} size="sm" seed={student.id} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-ink">{student.name}</span>
                              <span className="block truncate text-xs text-muted">
                                {student.gradeLevel} · {student.email}
                              </span>
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Good to know</CardTitle>
                  <p className="mt-1 text-sm text-muted">How this class page works for you.</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-4 text-sm leading-relaxed text-ink-soft">
                <p>
                  You can see the assignments set for this class along with their due dates and status. Classmates&apos;
                  details stay private.
                </p>
                <p>
                  Attendance for this class appears on the{" "}
                  <Link href="/dashboard/attendance" className="font-semibold text-brand hover:underline">
                    Attendance
                  </Link>{" "}
                  page.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
