import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ClipboardCheck, Download, FileSpreadsheet, GraduationCap, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AttendanceTrendChart, DistributionBars, FeeSplitBar } from "@/components/ui/charts";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { getRepo } from "@/lib/backend";
import { requireRolePage } from "@/lib/auth";
import { formatPercent } from "@/lib/format";

export const metadata: Metadata = { title: "Reports" };

const EXPORTS = [
  {
    type: "students",
    title: "Students",
    description: "Every enrolled student with grade, guardian names and enrolment date.",
  },
  {
    type: "fees",
    title: "Fees",
    description: "All assigned fees with amounts, due dates and current status.",
  },
  {
    type: "attendance",
    title: "Attendance",
    description: "Recent attendance records with date, student, class and status.",
  },
] as const;

export default async function ReportsPage() {
  const session = await requireRolePage("admin");
  const repo = getRepo(session);
  const report = await repo.getReportData();
  const { totals, studentsByGrade, classesBySubject, attendanceByClass, feeSummary, assignmentStats, attendanceTrend } =
    report;
  const currency = session.schoolCurrency;
  const hasFees = feeSummary.counts.paid + feeSummary.counts.pending + feeSummary.counts.overdue > 0;

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="A live picture of enrolment, attendance, fees and coursework across your school. Download CSV files for offline analysis."
        actions={
          <Link
            href="/api/export/students"
            prefetch={false}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export students
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Students" value={totals.students} hint="Enrolled" icon={GraduationCap} accent="brand" />
        <StatCard label="Teachers" value={totals.teachers} hint="On staff" icon={Users} accent="sage" />
        <StatCard label="Parents" value={totals.parents} hint="Guardian accounts" icon={Users} accent="marigold" />
        <StatCard label="Classes" value={totals.classes} hint="Active classes" icon={BookOpen} accent="ink" />
        <StatCard
          label="Attendance rate"
          value={formatPercent(totals.attendanceRate)}
          hint="Present + tardy count as attended"
          icon={ClipboardCheck}
          accent="brand"
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <section className="surface p-5 sm:p-6 lg:col-span-2" aria-labelledby="report-trend-heading">
          <h2 id="report-trend-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
            Attendance over the last 14 days
          </h2>
          <p className="mt-1 text-sm text-muted">Daily rate across every recorded class session.</p>
          <div className="mt-5">
            <AttendanceTrendChart points={attendanceTrend} />
          </div>
        </section>

        <section className="surface p-5 sm:p-6" aria-labelledby="report-assignments-heading">
          <h2 id="report-assignments-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
            Assignments
          </h2>
          <p className="mt-1 text-sm text-muted">Coursework set across all classes.</p>
          <dl className="mt-5 space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-soft/70 px-4 py-3.5">
              <dt className="text-sm font-semibold text-brand-dark">Upcoming</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums text-ink">{assignmentStats.upcoming}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-terracotta-soft px-4 py-3.5">
              <dt className="text-sm font-semibold text-[#8f3a1d]">Past due</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums text-ink">{assignmentStats.overdue}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-paper-deep px-4 py-3.5">
              <dt className="text-sm font-semibold text-ink-soft">Total</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums text-ink">{assignmentStats.total}</dd>
            </div>
          </dl>
        </section>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Students by grade</CardTitle>
              <p className="mt-1 text-sm text-muted">Where enrolment sits across the school.</p>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <DistributionBars items={studentsByGrade} unit="students" emptyLabel="No students enrolled yet." />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Classes by subject</CardTitle>
              <p className="mt-1 text-sm text-muted">How the timetable spreads across subjects.</p>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <DistributionBars
              items={classesBySubject}
              unit="classes"
              color="var(--color-marigold)"
              emptyLabel="No classes created yet."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Fee collection</CardTitle>
              <p className="mt-1 text-sm text-muted">Billed, collected and outstanding in {currency}.</p>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {hasFees ? (
              <FeeSplitBar summary={feeSummary} currency={currency} />
            ) : (
              <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                No fees have been assigned yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <section className="surface mt-6" aria-labelledby="report-class-attendance">
        <div className="border-b border-line px-5 py-4">
          <h2 id="report-class-attendance" className="font-display text-xl font-semibold tracking-tight text-ink">
            Attendance by class
          </h2>
          <p className="mt-1 text-sm text-muted">All-time rate for every class in the school.</p>
        </div>
        {attendanceByClass.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">No classes yet — create a class and take attendance to see this report.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[560px]">
              <thead>
                <tr>
                  <th scope="col">Class</th>
                  <th scope="col">Attended</th>
                  <th scope="col">Sessions</th>
                  <th scope="col">Attendance rate</th>
                </tr>
              </thead>
              <tbody>
                {attendanceByClass.map((row) => {
                  const rate = Math.max(0, Math.min(100, row.rate));
                  const barColor = rate >= 90 ? "bg-brand" : rate >= 75 ? "bg-marigold" : "bg-terracotta";
                  return (
                    <tr key={row.className}>
                      <td className="font-bold text-ink">{row.className}</td>
                      <td className="tabular-nums text-[13px]">{row.attended}</td>
                      <td className="tabular-nums text-[13px]">{row.total}</td>
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="h-2 w-32 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                            <span className={`block h-full rounded-full ${barColor}`} style={{ width: `${rate}%` }} />
                          </span>
                          <span className="w-14 text-[13px] font-bold tabular-nums text-ink">{formatPercent(row.rate)}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6" aria-labelledby="report-exports-heading">
        <div className="mb-3 flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-brand" aria-hidden="true" />
          <h2 id="report-exports-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
            Export data
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {EXPORTS.map((item) => (
            <div key={item.type} className="surface flex flex-col p-5">
              <h3 className="font-display text-lg font-semibold text-ink">{item.title} CSV</h3>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{item.description}</p>
              <Link
                href={`/api/export/${item.type}`}
                prefetch={false}
                className={buttonVariants({ variant: "secondary", size: "sm" }) + " mt-4 self-start"}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download {item.title.toLowerCase()}
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          Exports are generated live from your school&apos;s data and only include records from your own workspace. Attendance
          exports include the most recent 1,000 records.
        </p>
      </section>
    </div>
  );
}
