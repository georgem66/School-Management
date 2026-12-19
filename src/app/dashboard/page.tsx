import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  GraduationCap,
  ListChecks,
  MessageSquare,
  TriangleAlert,
  Users,
  Wallet,
} from "lucide-react";
import { AttendanceTrendChart, FeeSplitBar } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { AssignmentBadge } from "@/components/ui/status-badge";
import { Alert } from "@/components/ui/alert";
import { dueLabel } from "@/lib/analytics";
import { getRepo } from "@/lib/backend";
import { requireSession } from "@/lib/auth";
import { formatCurrency, formatDateTime, formatPercent } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Overview" };

const COPY = {
  admin: {
    eyebrow: "Admin overview",
    title: "School overview",
    description: "A live read on enrolment, attendance, fees and what's due across your school.",
  },
  teacher: {
    eyebrow: "Teaching desk",
    title: "Your teaching desk",
    description: "Classes, attendance and assignments for the students you teach — all in one place.",
  },
  student: {
    eyebrow: "Student portal",
    title: "Your school day",
    description: "What's due, how your attendance is tracking and where your fees stand.",
  },
  parent: {
    eyebrow: "Family portal",
    title: "Family overview",
    description: "Attendance, assignments and fees for the children linked to your account.",
  },
} as const;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requireSession();
  const sp = await searchParams;
  const denied = firstParam(sp.denied) === "1";
  const repo = getRepo(session);
  const data = await repo.getDashboard();
  const { stats, attendanceTrend, upcomingAssignments, recentActivity, feeSummary } = data;
  const currency = session.schoolCurrency;
  const role = session.role;
  const copy = COPY[role];
  const isStaff = role === "admin" || role === "teacher";
  const showFees = role !== "teacher";
  const outstanding = stats.pendingFeesAmount + stats.overdueFeesAmount;

  return (
    <div>
      <PageHeader eyebrow={copy.eyebrow} title={copy.title} description={copy.description} />

      {denied ? (
        <Alert tone="warning" className="mb-6" title="That page isn't available for your role">
          You were redirected here because your account doesn&apos;t have access to that area of the school.
        </Alert>
      ) : null}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {role === "admin" ? (
          <>
            <StatCard label="Students" value={stats.students} hint="Enrolled across all grades" icon={GraduationCap} accent="brand" />
            <StatCard
              label="Attendance rate"
              value={formatPercent(stats.attendanceRate)}
              hint="Present or tardy across recorded sessions"
              icon={ClipboardCheck}
              accent="marigold"
            />
            <StatCard label="Classes" value={stats.classes} hint={`${stats.teachers} ${stats.teachers === 1 ? "teacher" : "teachers"} on staff`} icon={BookOpen} accent="sage" />
            <StatCard
              label="Fees collected"
              value={formatCurrency(stats.collectedFeesAmount, currency)}
              hint={`${formatCurrency(outstanding, currency)} still outstanding`}
              icon={Wallet}
              accent="ink"
            />
          </>
        ) : null}

        {role === "teacher" ? (
          <>
            <StatCard label="Students taught" value={stats.students} hint="Across your classes" icon={GraduationCap} accent="brand" />
            <StatCard label="Your classes" value={stats.classes} hint="Assigned to you" icon={BookOpen} accent="sage" />
            <StatCard label="Attendance rate" value={formatPercent(stats.attendanceRate)} hint="In your classes" icon={ClipboardCheck} accent="marigold" />
            <StatCard
              label="Upcoming assignments"
              value={stats.upcomingAssignments}
              hint={stats.overdueAssignments > 0 ? `${stats.overdueAssignments} past due` : "Nothing past due"}
              icon={ListChecks}
              accent="ink"
            />
          </>
        ) : null}

        {role === "student" || role === "parent" ? (
          <>
            <StatCard
              label="Attendance rate"
              value={formatPercent(stats.attendanceRate)}
              hint={role === "parent" ? `For ${stats.students} ${stats.students === 1 ? "child" : "children"}` : "Present or tardy counts as attended"}
              icon={ClipboardCheck}
              accent="brand"
            />
            <StatCard label="Upcoming assignments" value={stats.upcomingAssignments} hint="Due soon" icon={ListChecks} accent="sage" />
            <StatCard
              label="Overdue assignments"
              value={stats.overdueAssignments}
              hint={stats.overdueAssignments > 0 ? "Past their due date" : "All caught up"}
              icon={CalendarCheck}
              accent="marigold"
            />
            <StatCard
              label={role === "parent" ? "Outstanding fees" : "Fee balance"}
              value={formatCurrency(outstanding, currency)}
              hint={stats.overdueFeesAmount > 0 ? `${formatCurrency(stats.overdueFeesAmount, currency)} overdue` : "Nothing overdue"}
              icon={Wallet}
              accent="ink"
            />
          </>
        ) : null}
      </div>

      {/* Primary grid */}
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <section className="surface p-5 sm:p-6 lg:col-span-2" aria-labelledby="trend-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="trend-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
                Attendance rhythm
              </h2>
              <p className="mt-1 text-sm text-muted">
                Daily attendance rate over the last 14 days{role === "admin" ? " across the school" : ""}.
              </p>
            </div>
            {attendanceTrend.length > 0 ? (
              <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-dark">
                {attendanceTrend.length} recorded {attendanceTrend.length === 1 ? "day" : "days"}
              </span>
            ) : null}
          </div>
          <div className="mt-5">
            <AttendanceTrendChart points={attendanceTrend} />
          </div>
        </section>

        <section className="surface flex flex-col p-5 sm:p-6" aria-labelledby="upcoming-heading">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="upcoming-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
                Upcoming assignments
              </h2>
              <p className="mt-1 text-sm text-muted">The next deadlines on the calendar.</p>
            </div>
            {stats.overdueAssignments > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-soft px-2.5 py-1 text-[11px] font-bold text-[#8f3a1d]">
                <TriangleAlert className="h-3 w-3" aria-hidden="true" />
                {stats.overdueAssignments} overdue
              </span>
            ) : null}
          </div>

          {upcomingAssignments.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="Nothing due right now"
              description="New assignments will appear here as soon as they are posted."
              className="flex-1 justify-center"
            />
          ) : (
            <ul className="mt-4 flex-1 space-y-2.5">
              {upcomingAssignments.map((assignment) => (
                <li
                  key={assignment.id}
                  className="rounded-xl border border-line/80 bg-paper/60 px-3.5 py-3 transition hover:border-line-strong"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink" title={assignment.title}>
                        {assignment.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {assignment.className} · {assignment.totalPoints} pts
                      </p>
                    </div>
                    <AssignmentBadge status={assignment.status} />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-brand">{dueLabel(assignment.dueDate)}</p>
                </li>
              ))}
            </ul>
          )}

          <Link
            href="/dashboard/assignments"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark"
          >
            View all assignments
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Fees */}
        {showFees ? (
          <section className="surface p-5 sm:p-6 lg:col-span-2" aria-labelledby="fees-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="fees-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
                  {role === "admin" ? "Fee collection" : "Fee status"}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {role === "admin"
                    ? `Billed, collected and outstanding amounts in ${currency}.`
                    : `What has been billed, paid and what's still open in ${currency}.`}
                </p>
              </div>
              <Link
                href="/dashboard/fees"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark"
              >
                {role === "admin" ? "Manage fees" : "View fees"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-5">
              <FeeSplitBar summary={feeSummary} currency={currency} />
            </div>
          </section>
        ) : null}

        {/* Activity or quick links */}
        {isStaff ? (
          <section
            className={`surface p-5 sm:p-6 ${showFees ? "lg:col-span-1" : "lg:col-span-1"}`}
            aria-labelledby="activity-heading"
          >
            <h2 id="activity-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
              Recent activity
            </h2>
            <p className="mt-1 text-sm text-muted">The latest changes in your school.</p>
            {recentActivity.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                Nothing logged yet. Changes you make will show up here.
              </p>
            ) : (
              <ol className="mt-4 space-y-3.5">
                {recentActivity.slice(0, 6).map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-marigold" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm leading-snug text-ink-soft">{entry.summary}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {entry.actorName} · {formatDateTime(entry.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ) : (
          <section className="surface p-5 sm:p-6" aria-labelledby="shortcuts-heading">
            <h2 id="shortcuts-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
              Jump back in
            </h2>
            <p className="mt-1 text-sm text-muted">The pages families open most often.</p>
            <div className="mt-4 space-y-2">
              {[
                {
                  href: role === "parent" ? "/dashboard/students" : "/dashboard/students",
                  label: role === "parent" ? "My children" : "My record",
                  icon: GraduationCap,
                },
                { href: "/dashboard/attendance", label: "Attendance history", icon: ClipboardCheck },
                { href: "/dashboard/classes", label: "Classes", icon: BookOpen },
                { href: "/dashboard/messages", label: "Messages & announcements", icon: MessageSquare },
              ].map((item) => (
                <Link
                  key={item.href + item.label}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl border border-line/80 bg-paper/60 px-3.5 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink"
                >
                  <item.icon className="h-4 w-4 text-brand" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-faint" aria-hidden="true" />
                </Link>
              ))}
            </div>
            {role === "parent" && stats.students === 0 ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-marigold/35 bg-marigold-soft/70 px-3.5 py-3 text-[13px] leading-relaxed text-[#6f4c0d]">
                <Users className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  No children are linked to your account yet. Ask your school administrator to connect your profile
                  to your child&apos;s student record.
                </span>
              </div>
            ) : null}
          </section>
        )}
      </div>
    </div>
  );
}
