import type {
  AssignmentState,
  AttendanceStatus,
  AttendanceTrendPoint,
  FeeEffectiveStatus,
  FeeStatus,
  FeeSummary,
  Paginated,
} from "./backend/types";
import { MAX_PAGE_SIZE } from "./backend/types";
import { todayISO } from "./format";

export const DAY_MS = 24 * 60 * 60 * 1000;

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Attendance rate counts present + tardy as attended. Returns 0 for no records. */
export function attendanceRate(records: { status: AttendanceStatus }[]): number {
  if (records.length === 0) return 0;
  const attended = records.filter((r) => r.status !== "absent").length;
  return round1((attended / records.length) * 100);
}

export function computeFeeEffectiveStatus(
  fee: { status: FeeStatus; dueDate: string },
  today: string = todayISO()
): FeeEffectiveStatus {
  if (fee.status === "paid") return "paid";
  return fee.dueDate < today ? "overdue" : "pending";
}

export function summarizeFees(
  fees: { amount: number; status: FeeStatus; dueDate: string }[],
  today: string = todayISO()
): FeeSummary {
  const summary: FeeSummary = {
    total: 0,
    collected: 0,
    pending: 0,
    overdue: 0,
    counts: { paid: 0, pending: 0, overdue: 0 },
  };
  for (const fee of fees) {
    const effective = computeFeeEffectiveStatus(fee, today);
    summary.total += fee.amount;
    summary[effective === "paid" ? "collected" : effective] += fee.amount;
    summary.counts[effective] += 1;
  }
  return {
    ...summary,
    total: Math.round(summary.total * 100) / 100,
    collected: Math.round(summary.collected * 100) / 100,
    pending: Math.round(summary.pending * 100) / 100,
    overdue: Math.round(summary.overdue * 100) / 100,
  };
}

export function buildAttendanceTrend(
  records: { date: string; status: AttendanceStatus }[],
  days = 14,
  now: Date = new Date()
): AttendanceTrendPoint[] {
  const buckets = new Map<string, { attended: number; total: number }>();
  const dates: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    dates.push(d.toISOString().slice(0, 10));
  }
  const wanted = new Set(dates);
  for (const record of records) {
    if (!wanted.has(record.date)) continue;
    const bucket = buckets.get(record.date) ?? { attended: 0, total: 0 };
    bucket.total += 1;
    if (record.status !== "absent") bucket.attended += 1;
    buckets.set(record.date, bucket);
  }
  return dates
    .filter((date) => (buckets.get(date)?.total ?? 0) > 0)
    .map((date) => {
      const { attended, total } = buckets.get(date)!;
      return { date, attended, total, rate: round1((attended / total) * 100) };
    });
}

export function assignmentState(dueDate: string, now: number = Date.now()): AssignmentState {
  return new Date(dueDate).getTime() < now ? "overdue" : "upcoming";
}

export function paginate<T>(items: T[], page = 1, pageSize = 8): Paginated<T> {
  const safeSize = Math.min(Math.max(1, Math.floor(pageSize) || 8), MAX_PAGE_SIZE);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (safePage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    total,
    page: safePage,
    pageSize: safeSize,
    totalPages,
  };
}

export function gradeRank(label: string): number {
  const normalized = label.trim().toLowerCase();
  if (normalized === "kindergarten" || normalized === "k") return 0;
  const match = normalized.match(/^grade\s+(\d+)$/);
  if (match) return Number(match[1]);
  const numberOnly = normalized.match(/^(\d+)$/);
  if (numberOnly) return Number(numberOnly[1]);
  return 1000;
}

export function comparisonGradeSort(a: string, b: string): number {
  const ra = gradeRank(a);
  const rb = gradeRank(b);
  if (ra !== rb) return ra - rb;
  return a.localeCompare(b);
}

export function startOfUTCDay(value: string | Date | number): number {
  const d = typeof value === "string" || typeof value === "number" ? new Date(value) : value;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function dueLabel(dueDate: string, now: number = Date.now()): string {
  const diffDays = Math.round((startOfUTCDay(dueDate) - startOfUTCDay(now)) / DAY_MS);
  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  if (diffDays > 1) return `Due in ${diffDays} days`;
  if (diffDays === -1) return "Overdue by 1 day";
  return `Overdue by ${Math.abs(diffDays)} days`;
}

export function timestampSlug(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
