import { describe, expect, it } from "vitest";
import {
  assignmentState,
  attendanceRate,
  buildAttendanceTrend,
  comparisonGradeSort,
  computeFeeEffectiveStatus,
  dueLabel,
  gradeRank,
  paginate,
  round1,
  startOfUTCDay,
  summarizeFees,
  timestampSlug,
} from "@/lib/analytics";

describe("attendanceRate", () => {
  it("returns 0 for no records", () => {
    expect(attendanceRate([])).toBe(0);
  });

  it("counts present and tardy as attended", () => {
    expect(
      attendanceRate([
        { status: "present" },
        { status: "present" },
        { status: "tardy" },
        { status: "absent" },
      ])
    ).toBe(75);
    expect(attendanceRate([{ status: "present" }, { status: "absent" }, { status: "absent" }])).toBe(33.3);
  });
});

describe("fee analytics", () => {
  const today = "2026-06-15";

  it("treats unpaid fees due before today as overdue", () => {
    expect(computeFeeEffectiveStatus({ status: "pending", dueDate: "2026-06-14" }, today)).toBe("overdue");
    expect(computeFeeEffectiveStatus({ status: "pending", dueDate: "2026-06-15" }, today)).toBe("pending");
    expect(computeFeeEffectiveStatus({ status: "pending", dueDate: "2026-07-01" }, today)).toBe("pending");
    expect(computeFeeEffectiveStatus({ status: "paid", dueDate: "2026-01-01" }, today)).toBe("paid");
  });

  it("summarises totals, buckets and counts without float drift", () => {
    const summary = summarizeFees(
      [
        { amount: 0.1, status: "paid", dueDate: "2026-01-01" },
        { amount: 0.2, status: "pending", dueDate: "2026-07-01" },
        { amount: 100.35, status: "pending", dueDate: "2026-06-01" },
        { amount: 49.35, status: "pending", dueDate: "2026-06-15" },
      ],
      today
    );
    expect(summary).toEqual({
      total: 150,
      collected: 0.1,
      pending: 49.55,
      overdue: 100.35,
      counts: { paid: 1, pending: 2, overdue: 1 },
    });
  });

  it("handles an empty list", () => {
    expect(summarizeFees([], today)).toEqual({
      total: 0,
      collected: 0,
      pending: 0,
      overdue: 0,
      counts: { paid: 0, pending: 0, overdue: 0 },
    });
  });
});

describe("buildAttendanceTrend", () => {
  const now = new Date("2026-06-15T12:00:00.000Z");

  it("buckets only dates in range that have records, in chronological order", () => {
    const trend = buildAttendanceTrend(
      [
        { date: "2026-06-15", status: "present" },
        { date: "2026-06-15", status: "absent" },
        { date: "2026-06-13", status: "tardy" },
        { date: "2026-06-13", status: "present" },
        { date: "2026-06-13", status: "present" },
        // Outside 3-day window: 2026-06-12, 2026-06-13 is start (inclusive)
      ],
      3,
      now
    );
    expect(trend).toEqual([
      { date: "2026-06-13", attended: 3, total: 3, rate: 100 },
      { date: "2026-06-15", attended: 1, total: 2, rate: 50 },
    ]);
  });

  it("returns an empty array when nothing falls in range", () => {
    expect(buildAttendanceTrend([{ date: "2020-01-01", status: "present" }], 14, now)).toEqual([]);
  });
});

describe("assignmentState", () => {
  it("marks past dates overdue and future dates upcoming", () => {
    const now = Date.parse("2026-06-15T12:00:00.000Z");
    expect(assignmentState("2026-06-15T11:59:59.000Z", now)).toBe("overdue");
    expect(assignmentState("2026-06-15T12:00:00.000Z", now)).toBe("upcoming");
    expect(assignmentState("2026-06-16T00:00:00.000Z", now)).toBe("upcoming");
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 23 }, (_, i) => i + 1);

  it("slices the requested page", () => {
    expect(paginate(items, 2, 10)).toEqual({
      items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      total: 23,
      page: 2,
      pageSize: 10,
      totalPages: 3,
    });
  });

  it("clamps out-of-range pages, sizes and bad input", () => {
    expect(paginate(items, 99, 10).page).toBe(3);
    expect(paginate(items, 99, 10).items).toEqual([21, 22, 23]);
    expect(paginate(items, 0, 0)).toMatchObject({ page: 1, pageSize: 8 });
    expect(paginate(items, Number.NaN, 500)).toMatchObject({ page: 1, pageSize: 100 });
    expect(paginate([], 3, 10)).toEqual({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 });
  });
});

describe("grade sorting helpers", () => {
  it("ranks grades numerically and handles unknowns last", () => {
    expect(gradeRank("Kindergarten")).toBe(0);
    expect(gradeRank("K")).toBe(0);
    expect(gradeRank("Grade 4")).toBe(4);
    expect(gradeRank("grade 12")).toBe(12);
    expect(gradeRank("7")).toBe(7);
    expect(gradeRank("Nursery")).toBe(1000);
  });

  it("sorts grade labels in human order", () => {
    expect(["Grade 10", "Grade 2", "Kindergarten", "Grade 9"].sort(comparisonGradeSort)).toEqual([
      "Kindergarten",
      "Grade 2",
      "Grade 9",
      "Grade 10",
    ]);
  });
});

describe("date labels", () => {
  it("describes due dates relative to today in UTC", () => {
    const now = Date.parse("2026-06-15T18:30:00.000Z");
    expect(dueLabel("2026-06-15T23:00:00.000Z", now)).toBe("Due today");
    expect(dueLabel("2026-06-16T08:00:00.000Z", now)).toBe("Due tomorrow");
    expect(dueLabel("2026-06-20T08:00:00.000Z", now)).toBe("Due in 5 days");
    expect(dueLabel("2026-06-14T08:00:00.000Z", now)).toBe("Overdue by 1 day");
    expect(dueLabel("2026-06-10T08:00:00.000Z", now)).toBe("Overdue by 5 days");
  });

  it("computes UTC day starts and slugs", () => {
    expect(startOfUTCDay("2026-06-15T23:59:59.000Z")).toBe(Date.UTC(2026, 5, 15));
    expect(round1(12.34)).toBe(12.3);
    expect(timestampSlug(new Date("2026-12-19T10:00:00.000Z"))).toBe("2026-12-19");
  });
});
