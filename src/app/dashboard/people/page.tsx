import type { Metadata } from "next";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { AddPersonButton, DeletePersonButton } from "@/components/features/people/person-dialogs";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { RoleBadge } from "@/components/ui/status-badge";
import { getRepo } from "@/lib/backend";
import { ROLES, type Role } from "@/lib/backend/types";
import { requireRolePage } from "@/lib/auth";
import { formatDate, fullName } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "People" };

const FILTER_ROLES: Role[] = ["admin", "teacher", "parent"];

function isFilterRole(value: string): value is Role {
  return FILTER_ROLES.includes(value as Role);
}

export default async function PeoplePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireRolePage("admin");
  const sp = await searchParams;
  const q = firstParam(sp.q).trim();
  const roleParam = firstParam(sp.role);
  const role = isFilterRole(roleParam) ? roleParam : undefined;
  const repo = getRepo(session);
  const people = await repo.getPeople({ search: q, role });
  const hasFilters = Boolean(q || role);

  const counts = people.reduce<Record<string, number>>((acc, p) => {
    acc[p.role] = (acc[p.role] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <PageHeader
        eyebrow="Staff & families"
        title="People"
        description="Teachers, parents and fellow administrators. Students are managed from the Students page."
        actions={<AddPersonButton />}
      />

      <form method="get" className="surface mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="people-search" className="field-label">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
            <Input id="people-search" name="q" defaultValue={q} placeholder="Name or email" className="pl-10" />
          </div>
        </div>
        <div className="sm:w-52">
          <label htmlFor="people-role" className="field-label">
            Role
          </label>
          <Select id="people-role" name="role" defaultValue={role ?? ""}>
            <option value="">All roles</option>
            {FILTER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r === "admin" ? "Administrators" : r === "teacher" ? "Teachers" : "Parents / Guardians"}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={buttonVariants({ variant: "ink" })}>
            Apply
          </button>
          {hasFilters ? (
            <Link href="/dashboard/people" className={buttonVariants({ variant: "ghost" })}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {people.length === 0 ? (
        <div className="table-shell">
          <EmptyState
            icon={Users}
            title={hasFilters ? "No people match those filters" : "No people yet"}
            description={
              hasFilters
                ? "Try a different name, email or role — or clear the filters."
                : "Add teachers and parents so they can sign in and use their portals."
            }
            action={
              hasFilters ? (
                <Link href="/dashboard/people" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  Clear filters
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="table-shell">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-4 py-3 text-xs font-semibold text-muted">
            <span>{people.length} {people.length === 1 ? "person" : "people"}</span>
            {(["admin", "teacher", "parent"] as const).map((r) =>
              counts[r] ? (
                <span key={r} className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                  {counts[r]} {r === "admin" ? (counts[r] === 1 ? "administrator" : "administrators") : r === "teacher" ? (counts[r] === 1 ? "teacher" : "teachers") : counts[r] === 1 ? "parent" : "parents"}
                </span>
              ) : null
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[780px]">
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Role</th>
                  <th scope="col">Connections</th>
                  <th scope="col">Added</th>
                  <th scope="col" className="text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {people.map((person) => {
                  const name = fullName(person.firstName, person.lastName);
                  const isSelf = person.id === session.id;
                  return (
                    <tr key={person.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar firstName={person.firstName} lastName={person.lastName} seed={person.id} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-ink">
                              {name}
                              {isSelf ? <span className="ml-2 rounded-full bg-paper-deep px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">You</span> : null}
                            </p>
                            <p className="truncate text-xs text-muted">{person.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <RoleBadge role={person.role} />
                      </td>
                      <td>
                        {person.role === "parent" ? (
                          person.linkedStudents.length > 0 ? (
                            <span className="text-[13px] text-ink-soft">
                              <span className="text-muted">Parent of </span>
                              {person.linkedStudents.join(", ")}
                            </span>
                          ) : (
                            <span className="text-xs text-faint">No children linked</span>
                          )
                        ) : person.role === "teacher" ? (
                          person.classesTaught.length > 0 ? (
                            <span className="text-[13px] text-ink-soft">
                              <span className="text-muted">Teaches </span>
                              {person.classesTaught.join(", ")}
                            </span>
                          ) : (
                            <span className="text-xs text-faint">No classes assigned</span>
                          )
                        ) : (
                          <span className="text-[13px] text-muted">Full school access</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-[13px] text-muted">{formatDate(person.createdAt)}</td>
                      <td>
                        <div className="flex justify-end">
                          {isSelf ? (
                            <span className="px-2 text-xs text-faint" title="You can't remove your own account">
                              —
                            </span>
                          ) : (
                            <DeletePersonButton id={person.id} name={name} />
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
      )}
      <p className="mt-3 text-xs text-muted">
        New accounts receive a one-time temporary password shown right after creation. Roles:{" "}
        {ROLES.map((r) => (r === "admin" ? "administrators" : r === "teacher" ? "teachers" : r === "parent" ? "parents" : "students")).join(", ")}.
      </p>
    </div>
  );
}
