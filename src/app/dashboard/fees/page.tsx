import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, Search, Wallet } from "lucide-react";
import { CreateFeeButton, FeeRowActions } from "@/components/features/fees/fee-dialogs";
import { buttonVariants } from "@/components/ui/button";
import { FeeSplitBar } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import { FeeStatusBadge } from "@/components/ui/status-badge";
import { summarizeFees } from "@/lib/analytics";
import { getRepo } from "@/lib/backend";
import { BILLING_ROLES } from "@/lib/backend/types";
import { requireSession } from "@/lib/auth";
import { formatCurrency, formatDate } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Fees" };

const COPY = {
  admin: {
    eyebrow: "Billing",
    title: "Fees",
    description: "Assign fees to students, record payments and keep an eye on what's overdue.",
  },
  student: {
    eyebrow: "Student portal",
    title: "My fees",
    description: "What has been billed to your account, what's been paid and what's still open.",
  },
  parent: {
    eyebrow: "Family portal",
    title: "Fees",
    description: "Fees assigned to the children linked to your account, and what's still outstanding.",
  },
} as const;

type StatusFilter = "all" | "paid" | "pending" | "overdue";

function isStatusFilter(value: string): value is StatusFilter {
  return value === "all" || value === "paid" || value === "pending" || value === "overdue";
}

export default async function FeesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireSession();
  if (!BILLING_ROLES.includes(session.role)) redirect("/dashboard?denied=1");

  const sp = await searchParams;
  const q = firstParam(sp.q).trim();
  const statusParam = firstParam(sp.status);
  const status: StatusFilter = isStatusFilter(statusParam) ? statusParam : "all";
  const role = session.role;
  const isAdmin = role === "admin";
  const copy = COPY[role as keyof typeof COPY];
  const currency = session.schoolCurrency;
  const repo = getRepo(session);
  const hasFilters = Boolean(q || status !== "all");

  const [allFees, fees, students] = await Promise.all([
    repo.getFees(),
    repo.getFees({ search: q, status }),
    isAdmin ? repo.getStudentOptions() : Promise.resolve([]),
  ]);

  const summary = summarizeFees(
    allFees.map((f) => ({ amount: f.amount, status: f.rawStatus, dueDate: f.dueDate }))
  );
  const showStudentColumn = role !== "student";

  return (
    <div>
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        actions={
          isAdmin ? (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/api/export/fees"
                prefetch={false}
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV
              </Link>
              <CreateFeeButton students={students} currency={currency} />
            </div>
          ) : undefined
        }
      />

      <section className="surface mb-5 p-5 sm:p-6" aria-labelledby="fee-summary-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="fee-summary-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
              {isAdmin ? "Collection summary" : "Balance summary"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {formatCurrency(summary.total, currency)} billed across {allFees.length} {allFees.length === 1 ? "fee" : "fees"}.
            </p>
          </div>
          <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-dark">
            {summary.total > 0 ? Math.round((summary.collected / summary.total) * 100) : 0}% collected
          </span>
        </div>
        <div className="mt-5">
          <FeeSplitBar summary={summary} currency={currency} />
        </div>
      </section>

      <form method="get" className="surface mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="fee-search" className="field-label">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
            <Input id="fee-search" name="q" defaultValue={q} placeholder={showStudentColumn ? "Title or student" : "Fee title"} className="pl-10" />
          </div>
        </div>
        <div className="sm:w-48">
          <label htmlFor="fee-status" className="field-label">
            Status
          </label>
          <Select id="fee-status" name="status" defaultValue={status}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="paid">Paid</option>
          </Select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={buttonVariants({ variant: "ink" })}>
            Apply
          </button>
          {hasFilters ? (
            <Link href="/dashboard/fees" className={buttonVariants({ variant: "ghost" })}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {fees.length === 0 ? (
        <div className="table-shell">
          <EmptyState
            icon={Wallet}
            title={hasFilters ? "No fees match those filters" : "No fees yet"}
            description={
              hasFilters
                ? "Try a different search or status — or clear the filters."
                : isAdmin
                  ? "Assign a fee to a student to start tracking what has been billed and paid."
                  : "When the school office assigns a fee to your account, it will appear here."
            }
            action={
              hasFilters ? (
                <Link href="/dashboard/fees" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  Clear filters
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="table-shell">
          <div className="overflow-x-auto">
            <table className="data-table min-w-[700px]">
              <thead>
                <tr>
                  <th scope="col">Fee</th>
                  {showStudentColumn ? <th scope="col">Student</th> : null}
                  <th scope="col">Due date</th>
                  <th scope="col" className="text-right">
                    Amount
                  </th>
                  <th scope="col">Status</th>
                  {isAdmin ? (
                    <th scope="col" className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {fees.map((fee) => (
                  <tr key={fee.id}>
                    <td>
                      <p className="font-bold text-ink">{fee.title}</p>
                      {fee.paidAt ? (
                        <p className="mt-0.5 text-xs text-muted">Paid {formatDate(fee.paidAt)}</p>
                      ) : null}
                    </td>
                    {showStudentColumn ? (
                      <td>
                        {isAdmin ? (
                          <Link href={`/dashboard/students/${fee.studentId}`} className="font-semibold text-brand hover:underline">
                            {fee.studentName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink-soft">{fee.studentName}</span>
                        )}
                      </td>
                    ) : null}
                    <td className="whitespace-nowrap text-[13px]">{formatDate(fee.dueDate + "T00:00:00Z")}</td>
                    <td className="text-right font-bold tabular-nums text-ink">{formatCurrency(fee.amount, currency)}</td>
                    <td>
                      <FeeStatusBadge status={fee.status} />
                    </td>
                    {isAdmin ? (
                      <td>
                        <FeeRowActions fee={fee} />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="mt-3 text-xs text-muted">
        {isAdmin
          ? "Marking a fee as paid records the date automatically. Payments are recorded manually — EduManage does not process card payments."
          : "Fee statuses are updated by the school office. Contact the office if a payment you made isn't reflected here."}
      </p>
    </div>
  );
}
