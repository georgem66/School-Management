import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Clock, MapPin, Search, UserRound } from "lucide-react";
import { CreateClassButton, type TeacherOption } from "@/components/features/classes/class-dialogs";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { getRepo } from "@/lib/backend";
import { GRADE_LEVELS } from "@/lib/backend/types";
import { requireSession } from "@/lib/auth";
import { formatSchedule, fullName } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Classes" };

const COPY = {
  admin: {
    eyebrow: "Academic programme",
    title: "Classes",
    description:
      "Every class in your school with its teacher, weekly schedule and enrolled students. Open a class to manage its roster.",
  },
  teacher: {
    eyebrow: "Teaching load",
    title: "My classes",
    description: "Classes assigned to you. Take attendance and set assignments for each one.",
  },
  student: {
    eyebrow: "Student portal",
    title: "My classes",
    description: "The classes you are enrolled in this term, with teachers and schedules.",
  },
  parent: {
    eyebrow: "Family portal",
    title: "Classes",
    description: "Classes your children are enrolled in, with teachers and weekly schedules.",
  },
} as const;

export default async function ClassesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireSession();
  const sp = await searchParams;
  const q = firstParam(sp.q).trim();
  const grade = firstParam(sp.grade);
  const repo = getRepo(session);
  const canManage = session.role === "admin";
  const copy = COPY[session.role];
  const hasFilters = Boolean(q || grade);

  const [classes, teachersRaw] = await Promise.all([
    repo.getClasses({ search: q, grade: grade || undefined }),
    canManage ? repo.getPeople({ role: "teacher" }) : Promise.resolve([]),
  ]);

  const teachers: TeacherOption[] = teachersRaw.map((t) => ({
    id: t.id,
    name: fullName(t.firstName, t.lastName),
  }));

  return (
    <div>
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        actions={canManage ? <CreateClassButton teachers={teachers} /> : undefined}
      />

      <form method="get" className="surface mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="class-search" className="field-label">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
            <Input
              id="class-search"
              name="q"
              defaultValue={q}
              placeholder="Class, subject, room or teacher"
              className="pl-10"
            />
          </div>
        </div>
        <div className="sm:w-48">
          <label htmlFor="class-grade" className="field-label">
            Grade
          </label>
          <Select id="class-grade" name="grade" defaultValue={grade}>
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
            <Link href="/dashboard/classes" className={buttonVariants({ variant: "ghost" })}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {classes.length === 0 ? (
        <div className="table-shell">
          <EmptyState
            icon={BookOpen}
            title={hasFilters ? "No classes match those filters" : "No classes yet"}
            description={
              hasFilters
                ? "Try a different search or grade level — or clear the filters."
                : session.role === "admin"
                  ? "Create your first class, assign a teacher and build its roster."
                  : session.role === "teacher"
                    ? "You are not assigned to any classes yet. An administrator can assign classes to you."
                    : "Classes will appear here once you or your child are enrolled in them."
            }
            action={
              hasFilters ? (
                <Link href="/dashboard/classes" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  Clear filters
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {classes.map((cls) => (
            <Link
              key={cls.id}
              href={`/dashboard/classes/${cls.id}`}
              className="surface group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-[var(--shadow-lift)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">{cls.subject}</p>
                  <h2 className="mt-1 truncate font-display text-xl font-semibold tracking-tight text-ink group-hover:text-brand-dark">
                    {cls.name}
                  </h2>
                </div>
                <span className="shrink-0 rounded-full bg-paper-deep px-2.5 py-1 text-xs font-bold text-ink-soft">
                  {cls.gradeLevel}
                </span>
              </div>

              <dl className="mt-4 space-y-2 text-[13px] text-ink-soft">
                <div className="flex items-center gap-2">
                  <UserRound className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  <dt className="sr-only">Teacher</dt>
                  <dd className="truncate">{cls.teacherName ?? "No teacher assigned"}</dd>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  <dt className="sr-only">Schedule</dt>
                  <dd className="line-clamp-2">{formatSchedule(cls.schedule)}</dd>
                </div>
                {cls.room ? (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                    <dt className="sr-only">Room</dt>
                    <dd className="truncate">{cls.room}</dd>
                  </div>
                ) : null}
              </dl>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs font-semibold text-muted">
                <span>
                  {cls.studentCount} {cls.studentCount === 1 ? "student" : "students"}
                </span>
                <span>
                  {cls.assignmentCount} {cls.assignmentCount === 1 ? "assignment" : "assignments"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
