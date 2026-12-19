import { describe, expect, it } from "vitest";
import {
  addDaysISO,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPercent,
  formatSchedule,
  formatShortDate,
  fullName,
  initials,
  previewBody,
  slugify,
  toDateInput,
  toDateTimeInput,
  todayISO,
  truncate,
} from "@/lib/format";

describe("name helpers", () => {
  it("builds initials from trimmed names", () => {
    expect(initials("Amara", "Okafor")).toBe("AO");
    expect(initials("  thandiwe ", "dlamini")).toBe("TD");
    expect(initials("", "")).toBe("?");
  });

  it("joins full names without extra whitespace", () => {
    expect(fullName("Daniel", "Mensah")).toBe("Daniel Mensah");
    expect(fullName("Daniel", "")).toBe("Daniel");
  });
});

describe("formatCurrency", () => {
  it("omits cents for whole amounts and keeps them for fractions", () => {
    expect(formatCurrency(1200, "USD")).toBe("$1,200");
    expect(formatCurrency(12.5, "USD")).toBe("$12.50");
    expect(formatCurrency(0, "USD")).toBe("$0");
  });

  it("falls back gracefully for invalid currency codes", () => {
    expect(formatCurrency(10, "NOT-A-CURRENCY")).toBe("NOT-A-CURRENCY 10.00");
  });
});

describe("date formatting (UTC deterministic)", () => {
  it("formats dates and datetimes in UTC", () => {
    expect(formatDate("2026-12-19T23:30:00.000Z")).toBe("Dec 19, 2026");
    expect(formatShortDate("2026-01-05T00:00:00.000Z")).toBe("Jan 5");
    expect(formatDateTime("2026-03-08T14:05:00.000Z")).toBe("Mar 8, 2:05 PM");
  });

  it("returns an em dash for missing or invalid values", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
    expect(formatShortDate("")).toBe("—");
    expect(formatDateTime("nope")).toBe("—");
  });

  it("computes ISO dates in UTC", () => {
    const fixed = new Date("2026-12-30T22:15:00.000Z");
    expect(todayISO(fixed)).toBe("2026-12-30");
    expect(addDaysISO(5, fixed)).toBe("2027-01-04");
    expect(addDaysISO(-31, fixed)).toBe("2026-11-29");
  });

  it("converts values for date and datetime-local inputs", () => {
    expect(toDateTimeInput("2026-05-04T09:07:45.000Z")).toBe("2026-05-04T09:07");
    expect(toDateInput("2026-05-04T23:59:00.000Z")).toBe("2026-05-04");
    expect(toDateTimeInput("invalid")).toBe("");
    expect(toDateInput(new Date("2026-01-01T00:00:00.000Z"))).toBe("2026-01-01");
  });
});

describe("formatPercent", () => {
  it("rounds to one decimal and drops trailing zeroes", () => {
    expect(formatPercent(100)).toBe("100%");
    expect(formatPercent(94.23)).toBe("94.2%");
    expect(formatPercent(66.66)).toBe("66.7%");
    expect(formatPercent(0)).toBe("0%");
  });

  it("handles non-finite input", () => {
    expect(formatPercent(Number.NaN)).toBe("0%");
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe("0%");
  });
});

describe("slugify", () => {
  it("creates lowercase hyphenated slugs", () => {
    expect(slugify("Maplewood Academy")).toBe("maplewood-academy");
    expect(slugify("  St. Mary's  High — 2026! ")).toBe("st-mary-s-high-2026");
    expect(slugify("École Internationale")).toBe("ecole-internationale");
  });

  it("caps at 32 characters and trims trailing hyphens", () => {
    const slug = slugify("A very long school name that keeps going and going forever");
    expect(slug.length).toBeLessThanOrEqual(32);
    expect(slug.endsWith("-")).toBe(false);
    expect(slug.startsWith("-")).toBe(false);
  });
});

describe("text helpers", () => {
  it("formats schedules", () => {
    expect(formatSchedule([])).toBe("Schedule not set");
    expect(formatSchedule([{ day: "Mon", start: "09:00", end: "10:00" }])).toBe("Mon 09:00–10:00");
    expect(
      formatSchedule([
        { day: "Mon", start: "09:00", end: "10:00" },
        { day: "Wed", start: "09:00", end: "10:00" },
      ])
    ).toBe("Mon 09:00–10:00 · Wed 09:00–10:00");
  });

  it("truncates with an ellipsis and collapses whitespace in previews", () => {
    expect(truncate("short", 10)).toBe("short");
    expect(truncate("abcdefghij", 5)).toBe("abcd…");
    expect(previewBody("Hello\n\n   world\tagain", 12)).toBe("Hello world…");
    expect(previewBody("Hi there", 40)).toBe("Hi there");
  });
});
