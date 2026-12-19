import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, ListChecks, Search } from "lucide-react";
import {
  CreateAssignmentButton,
  DeleteAssignmentButton,
  EditAssignmentButton,
  type ClassChoice,
} from "@/components/features/assignments/assignment-dialogs";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { AssignmentBadge } from "@/components/ui/status-badge";
import { getRepo } from "@/lib/backend";
import { requireSession } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Assignments" };

const COPY = {
  admin: {
    eyebrow: "Coursework",
    title: "Assignments",
    description: "Every assignment set across the school. Post new work, adjust deadlines or remove old tasks.",
  },
  teacher: {
    eyebrow: "Coursework",
    title: "Assignments",
    description: "Work set for the classes you teach. Post new assignments and track what's upcoming or past due.",
  },
  student: {
    eyebrow: "Student portal",
    title: "My assignments",
    description: "Everything set for your classes, with deadlines and point values.",
  },
  parent: {
    eyebrow: "Family portal",
    title: "Assignments",
    description: "Work set for your children's classes, with deadlines and point values.",
  },
} as const;

function isStatusFilter(value: string): value is "upcoming" | "overdue" {
  return value === "upcoming" || value === "overdue";
}

export default async function AssignmentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireSession();
  const sp = await searchParams;
  const q = firstParam(sp.q).trim();
  const statusParam = firstParam(sp.status);
  const status = isStatusFilter(statusParam) ? statusParam : undefined;
  const role = session.role;
  const isStaff = role === "admin" || role === "teacher";
  const copy = COPY[role];
  const hasFilters = Boolean(q || status);
  const repo = getRepo(session);

  const [assignments, classes] = await Promise.all([
    repo.getAssignments({ search: q, status: status ?? "all" }),
    isStaff ? repo.getClasses() : Promise.resolve([]),
  ]);

  const manageable: ClassChoice[] = classes
    .filter((cls) => role === "admin" || cls.teacherId === session.id)
    .map((cls) => ({ id: cls.id, name: cls.name, gradeLevel: cls.gradeLevel }));
  const manageableIds = new Set(manageable.map((cls) => cls.id));

  const overdue = assignments.filter((a) => a.status === "overdue").length;
  const upcoming = assignments.filter((a) => a.status === "upcoming").length;

  return (
    <div>
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        actions={isStaff ? <CreateAssignmentButton classes={manageable} /> : undefined}
      />

      {isStaff && manageable.length === 0 ? (
        <Alert tone="info" className="mb-5">
          {role === "admin"
            ? "Create a class first — assignments are always set for a class."
            : "You aren't assigned to any classes yet, so you can't post assignments. An administrator can assign classes to you."}
        </Alert>
      ) : null}

      <form method="get" className="surface mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="assignment-search" className="field-label">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
            <Input id="assignment-search" name="q" defaultValue={q} placeholder="Title, instructions or class" className="pl-10" />
          </div>
        </div>
        <div className="sm:w-48">
          <label htmlFor="assignment-status" className="field-label">
            Status
          </label>
          <Select id="assignment-status" name="status" defaultValue={status ?? ""}>
            <option value="">All</option>
            <option value="upcoming">Upcoming</option>
            <option value="overdue">Past due</option>
          </Select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={buttonVariants({ variant: "ink" })}>
            Apply
          </button>
          {hasFilters ? (
            <Link href="/dashboard/assignments" className={buttonVariants({ variant: "ghost" })}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {assignments.length === 0 ? (
        <div className="table-shell">
          <EmptyState
            icon={ListChecks}
            title={hasFilters ? "No assignments match those filters" : "No assignments yet"}
            description={
              hasFilters
                ? "Try a different search or status — or clear the filters."
                : isStaff
                  ? role === "admin"
                    ? "Post the first assignment for a class. Students and parents will see it in their portals right away."
                    : "Post an assignment for one of your classes. Enrolled students will see it straight away."
                  : "When teachers set work for your classes, it will show up here with its deadline."
            }
            action={
              hasFilters ? (
                <Link href="/dashboard/assignments" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  Clear filters
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : isStaff ? (
        <div className="table-shell">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-4 py-3 text-xs font-semibold text-muted">
            <span>
              {assignments.length} {assignments.length === 1 ? "assignment" : "assignments"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              {upcoming} upcoming
            </span>
            {overdue > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-terracotta" aria-hidden="true" />
                {overdue} past due
              </span>
            ) : null}
          </div>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[820px]">
              <thead>
                <tr>
                  <th scope="col">Assignment</th>
                  <th scope="col">Class</th>
                  <th scope="col">Due</th>
                  <th scope="col">Points</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((assignment) => {
                  const canManage = manageableIds.has(assignment.classId);
                  return (
                    <tr key={assignment.id}>
                      <td className="max-w-[22rem]">
                        <p className="font-bold text-ink">{assignment.title}</p>
                        {assignment.description ? (
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">{assignment.description}</p>
                        ) : null}
                      </td>
                      <td>
                        <Link
                          href={`/dashboard/classes/${assignment.classId}`}
                          className="text-[13px] font-semibold text-ink-soft hover:text-brand hover:underline"
                        >
                          {assignment.className}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap text-[13px]">{formatDateTime(assignment.dueDate)}</td>
                      <td className="tabular-nums text-[13px]">{assignment.totalPoints}</td>
                      <td>
                        <AssignmentBadge status={assignment.status} />
                      </td>
                      <td>
                        <div className="flex justify-end gap-0.5">
                          {canManage ? (
                            <>
                              <EditAssignmentButton
                                key={`edit-${assignment.id}-${assignment.dueDate}`}
                                assignment={assignment}
                                classes={manageable}
                              />
                              <DeleteAssignmentButton id={assignment.id} title={assignment.title} />
                            </>
                          ) : (
                            <span className="px-2 text-xs text-faint" title="Only this class's teacher or an administrator can change it">
                              View only
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <ul className="space-y-3">
          {assignments.map((assignment) => (
            <li key={assignment.id} className="surface flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-semibold leading-snug tracking-tight text-ink">{assignment.title}</h2>
                  <AssignmentBadge status={assignment.status} />
                </div>
                {assignment.description ? (
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{assignment.description}</p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                  <Link
                    href={`/dashboard/classes/${assignment.classId}`}
                    className="font-semibold text-brand hover:underline"
                  >
                    {assignment.className}
                  </Link>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    Due {formatDateTime(assignment.dueDate)}
                  </span>
                  <Badge tone="neutral">{assignment.totalPoints} points</Badge>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
