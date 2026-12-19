import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, GraduationCap, Search } from "lucide-react";
import { AddStudentButton, StudentRowActions, type ParentOption } from "@/components/features/students/student-dialogs";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { getRepo } from "@/lib/backend";
import { GRADE_LEVELS } from "@/lib/backend/types";
import { requireSession } from "@/lib/auth";
import { fullName } from "@/lib/format";
import { buildQuery, firstParam, pageParam, type SearchParams } from "@/lib/params";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Students" };

const PAGE_SIZE = 8;

const COPY = {
  admin: {
    eyebrow: "Student records",
    title: "Students",
    description: "Every enrolled student, their guardians and class placements. Enroll new students or open a record to manage it.",
  },
  teacher: {
    eyebrow: "Student directory",
    title: "Students",
    description: "Students across the school. Open a record to see classes, attendance history and assignments.",
  },
  student: {
    eyebrow: "Student portal",
    title: "My record",
    description: "Your enrolment details, guardians and classes at a glance.",
  },
  parent: {
    eyebrow: "Family portal",
    title: "My children",
    description: "The students linked to your guardian account — open a record to see classes, attendance and fees.",
  },
} as const;

export default async function StudentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireSession();
  const sp = await searchParams;
  const q = firstParam(sp.q).trim();
  const grade = firstParam(sp.grade);
  const page = pageParam(sp.page);
  const repo = getRepo(session);
  const copy = COPY[session.role];
  const canManage = session.role === "admin";
  const isStaff = session.role === "admin" || session.role === "teacher";
  const selfService = session.role === "student" || session.role === "parent";

  const [result, parentsRaw] = await Promise.all([
    repo.getStudents({ search: q, grade: grade || undefined, page, pageSize: PAGE_SIZE }),
    canManage ? repo.getPeople({ role: "parent" }) : Promise.resolve([]),
  ]);

  const parents: ParentOption[] = parentsRaw.map((p) => ({
    id: p.id,
    name: fullName(p.firstName, p.lastName),
    email: p.email,
  }));

  const hasFilters = Boolean(q || grade);
  const showingFrom = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const showingTo = Math.min(result.page * result.pageSize, result.total);

  return (
    <div>
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        actions={canManage ? <AddStudentButton parents={parents} /> : undefined}
      />

      <form method="get" className="surface mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="student-search" className="field-label">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
            <Input
              id="student-search"
              name="q"
              defaultValue={q}
              placeholder="Name, email or student number"
              className="pl-10"
            />
          </div>
        </div>
        <div className="sm:w-48">
          <label htmlFor="student-grade" className="field-label">
            Grade
          </label>
          <Select id="student-grade" name="grade" defaultValue={grade}>
            <option value="">All grades</option>
            {GRADE_LEVELS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={buttonVariants({ variant: "ink" })}>
            Apply
          </button>
          {hasFilters ? (
            <Link href="/dashboard/students" className={buttonVariants({ variant: "ghost" })}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {result.items.length === 0 ? (
        <div className="table-shell">
          <EmptyState
            icon={GraduationCap}
            title={
              hasFilters
                ? "No students match those filters"
                : session.role === "parent"
                  ? "No children linked yet"
                  : session.role === "student"
                    ? "No student record found"
                    : "No students yet"
            }
            description={
              hasFilters
                ? "Try a different name, email, student number or grade — or clear the filters."
                : session.role === "parent"
                  ? "Ask your school administrator to link your guardian account to your child's student record."
                  : session.role === "student"
                    ? "Your account isn't linked to a student record yet. Contact your school office."
                    : canManage
                      ? "Enroll your first student to start tracking attendance, assignments and fees."
                      : "Students will appear here once they are enrolled."
            }
            action={
              hasFilters ? (
                <Link href="/dashboard/students" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  Clear filters
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="table-shell">
          <div className="overflow-x-auto">
            <table className="data-table min-w-[760px]">
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Student no.</th>
                  <th scope="col">Grade</th>
                  <th scope="col">Guardians</th>
                  <th scope="col">Classes</th>
                  <th scope="col" className="text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((student) => {
                  const name = fullName(student.firstName, student.lastName);
                  return (
                    <tr key={student.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar firstName={student.firstName} lastName={student.lastName} seed={student.id} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-ink">{name}</p>
                            <p className="truncate text-xs text-muted">{student.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="font-mono text-[13px] text-muted">{student.studentNumber}</td>
                      <td>
                        <span className="inline-flex rounded-full bg-paper-deep px-2.5 py-1 text-xs font-bold text-ink-soft">
                          {student.gradeLevel}
                        </span>
                      </td>
                      <td>
                        {student.guardians.length === 0 ? (
                          <span className="text-xs text-faint">None linked</span>
                        ) : (
                          <div className="max-w-[15rem]">
                            <p className="truncate text-[13px] font-semibold text-ink-soft">
                              {student.guardians.map((g) => g.name).join(", ")}
                            </p>
                            {student.guardians[0]?.relationship ? (
                              <p className="text-xs text-muted">{student.guardians[0].relationship}</p>
                            ) : null}
                          </div>
                        )}
                      </td>
                      <td className="tabular-nums">{student.classCount}</td>
                      <td>
                        {isStaff ? (
                          <StudentRowActions
                            student={student}
                            canManage={canManage}
                            detailHref={`/dashboard/students/${student.id}`}
                          />
                        ) : (
                          <div className="flex justify-end">
                            <Link
                              href={`/dashboard/students/${student.id}`}
                              className="inline-flex h-8 items-center rounded-full px-3 text-[13px] font-semibold text-brand transition hover:bg-brand-soft"
                            >
                              View<span className="sr-only"> {name}</span>
                            </Link>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {result.total > result.pageSize ? (
            <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-medium text-muted">
                Showing <span className="font-bold text-ink-soft">{showingFrom}</span>–
                <span className="font-bold text-ink-soft">{showingTo}</span> of{" "}
                <span className="font-bold text-ink-soft">{result.total}</span> {result.total === 1 ? "student" : "students"}
              </p>
              <div className="flex items-center gap-2">
                {result.page > 1 ? (
                  <Link
                    href={`/dashboard/students${buildQuery({ q, grade, page: result.page - 1 })}`}
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Previous
                  </Link>
                ) : (
                  <span className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "pointer-events-none opacity-45")}>
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Previous
                  </span>
                )}
                <span className="px-1 text-xs font-semibold text-muted">
                  Page {result.page} of {result.totalPages}
                </span>
                {result.page < result.totalPages ? (
                  <Link
                    href={`/dashboard/students${buildQuery({ q, grade, page: result.page + 1 })}`}
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "pointer-events-none opacity-45")}>
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}
      <p className="mt-3 text-xs text-muted">
        {selfService
          ? "You can only see student records linked to your own account. Other families' records stay private."
          : "Every record shown belongs to your school's workspace. Other schools on EduManage can never see it."}
      </p>
    </div>
  );
}
