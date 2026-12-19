import { describe, expect, it } from "vitest";
import {
  announcementAudienceSchema,
  announcementSchema,
  attendanceRecordsSchema,
  attendanceSaveSchema,
  changePasswordSchema,
  emailSchema,
  feeCreateSchema,
  firstZodError,
  getOptionalString,
  getRawString,
  getString,
  loginSchema,
  messageSchema,
  personCreateSchema,
  resetPasswordSchema,
  scheduleSchema,
  schoolSettingsSchema,
  signupSchema,
  studentCreateSchema,
  studentUpdateSchema,
  subdomainSchema,
} from "@/lib/validation";

function formData(entries: Record<string, string | string[]>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    if (Array.isArray(value)) value.forEach((v) => fd.append(key, v));
    else fd.set(key, value);
  }
  return fd;
}

describe("FormData helpers", () => {
  const fd = formData({ name: "  Maplewood  ", empty: "   ", raw: "  keep spaces  " });

  it("trims strings and ignores non-strings", () => {
    expect(getString(fd, "name")).toBe("Maplewood");
    expect(getString(fd, "empty")).toBe("");
    expect(getString(fd, "missing")).toBe("");
    expect(getString(fd, "name")).not.toBe("  Maplewood  ");
  });

  it("reads raw and optional strings", () => {
    expect(getRawString(fd, "raw")).toBe("  keep spaces  ");
    expect(getOptionalString(fd, "name")).toBe("Maplewood");
    expect(getOptionalString(fd, "empty")).toBeUndefined();
  });

  it("returns the first human-readable issue", () => {
    const result = signupSchema.safeParse({
      schoolName: "",
      subdomain: "Bad Subdomain!",
      firstName: "",
      lastName: "",
      email: "nope",
      password: "short",
      confirmPassword: "short",
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(firstZodError(result.error)).toBe("School name is required");
  });
});

describe("email and subdomain", () => {
  it("normalises emails", () => {
    expect(emailSchema.parse("  Admin@School.ORG ")).toBe("admin@school.org");
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
    expect(emailSchema.safeParse("").success).toBe(false);
  });

  it("validates subdomain rules", () => {
    expect(subdomainSchema.parse("maplewood")).toBe("maplewood");
    expect(subdomainSchema.parse("  Maple-Wood-2 ")).toBe("maple-wood-2");
    expect(subdomainSchema.safeParse("ab").success).toBe(false);
    expect(subdomainSchema.safeParse("-maplewood").success).toBe(false);
    expect(subdomainSchema.safeParse("maplewood-").success).toBe(false);
    expect(subdomainSchema.safeParse("maple_wood").success).toBe(false);
    expect(subdomainSchema.safeParse("a".repeat(33)).success).toBe(false);
  });
});

describe("auth schemas", () => {
  it("validates login", () => {
    expect(loginSchema.safeParse({ email: "user@demo.com", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "user@demo.com", password: "" }).success).toBe(false);
  });

  it("requires matching passwords on signup", () => {
    const base = {
      schoolName: "New School",
      subdomain: "new-school",
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@new.example",
      password: "password123",
      confirmPassword: "password123",
    };
    expect(signupSchema.safeParse(base).success).toBe(true);
    const mismatch = signupSchema.safeParse({ ...base, confirmPassword: "different" });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) expect(mismatch.error.issues[0].message).toBe("Passwords do not match");
    expect(signupSchema.safeParse({ ...base, password: "short", confirmPassword: "short" }).success).toBe(false);
  });

  it("validates new password confirmation and length", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "old-password",
        newPassword: "new-password",
        confirmPassword: "new-password",
      }).success
    ).toBe(true);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "",
        newPassword: "new-password",
        confirmPassword: "other-password",
      }).success
    ).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: "short", confirmPassword: "short" }).success).toBe(false);
  });
});

describe("student, person and schedule schemas", () => {
  it("accepts a minimal student and optional fields", () => {
    const minimal = studentCreateSchema.parse({
      firstName: "Thandiwe",
      lastName: "Dlamini",
      email: "thandiwe@school.org",
      gradeLevel: "Grade 10",
    });
    expect(minimal.guardianMode).toBe("none");
    expect(minimal.studentNumber).toBeUndefined();

    const full = studentCreateSchema.parse({
      firstName: "Thandiwe",
      lastName: "Dlamini",
      email: "thandiwe@school.org",
      studentNumber: "MW-2026-001",
      gradeLevel: "Grade 10",
      dateOfBirth: "2010-03-14",
      address: "18 Cedar Street",
      guardianMode: "new",
      guardianFirstName: "Naledi",
      guardianLastName: "Dlamini",
      guardianEmail: "naledi@example.com",
    });
    expect(full.dateOfBirth).toBe("2010-03-14");
    expect(studentCreateSchema.safeParse({ ...full, studentNumber: "bad number!" }).success).toBe(false);
    expect(studentCreateSchema.safeParse({ ...full, dateOfBirth: "14/03/2010" }).success).toBe(false);
  });

  it("requires a student number when updating", () => {
    expect(
      studentUpdateSchema.safeParse({
        firstName: "A",
        lastName: "B",
        studentNumber: "MW-001",
        gradeLevel: "Grade 9",
      }).success
    ).toBe(true);
    expect(
      studentUpdateSchema.safeParse({ firstName: "A", lastName: "B", gradeLevel: "Grade 9" }).success
    ).toBe(false);
  });

  it("restricts person roles", () => {
    const base = { firstName: "A", lastName: "B", email: "a@b.co" };
    expect(personCreateSchema.safeParse({ ...base, role: "teacher" }).success).toBe(true);
    expect(personCreateSchema.safeParse({ ...base, role: "student" }).success).toBe(false);
    expect(personCreateSchema.safeParse({ ...base, role: "superadmin" }).success).toBe(false);
  });

  it("validates schedule slots", () => {
    expect(
      scheduleSchema.safeParse([
        { day: "Mon", start: "09:00", end: "10:15" },
        { day: "Fri", start: "23:59", end: "00:00" },
      ]).success
    ).toBe(true);
    expect(scheduleSchema.safeParse([{ day: "Sat", start: "09:00", end: "10:00" }]).success).toBe(false);
    expect(scheduleSchema.safeParse([{ day: "Mon", start: "9:00", end: "10:00" }]).success).toBe(false);
    expect(scheduleSchema.safeParse([{ day: "Mon", start: "24:00", end: "10:00" }]).success).toBe(false);
  });
});

describe("attendance, fees, messages and announcements", () => {
  it("validates attendance records and JSON wrapper", () => {
    expect(attendanceRecordsSchema.safeParse([{ studentId: "st-1", status: "present" }]).success).toBe(true);
    expect(attendanceRecordsSchema.safeParse([{ studentId: "st-1", status: "late" }]).success).toBe(false);
    expect(
      attendanceSaveSchema.safeParse({ classId: "c-1", date: "2026-02-30", recordsJson: "[]" }).success
    ).toBe(true); // regex-only date validation; real date checks happen at the DB boundary
    expect(attendanceSaveSchema.safeParse({ classId: "c-1", date: "2026-2-3", recordsJson: "[]" }).success).toBe(false);
    expect(attendanceSaveSchema.safeParse({ classId: "c-1", date: "2026-02-03", recordsJson: "" }).success).toBe(false);
  });

  it("validates fee amounts to two decimal places", () => {
    expect(
      feeCreateSchema.safeParse({ studentId: "st-1", title: "Tuition", amount: "250.50", dueDate: "2026-07-01" })
        .success
    ).toBe(true);
    expect(
      feeCreateSchema.safeParse({ studentId: "st-1", title: "Tuition", amount: "250.555", dueDate: "2026-07-01" })
        .success
    ).toBe(false);
    expect(
      feeCreateSchema.safeParse({ studentId: "st-1", title: "Tuition", amount: "0", dueDate: "2026-07-01" }).success
    ).toBe(false);
    expect(
      feeCreateSchema.safeParse({ studentId: "st-1", title: "Tuition", amount: "abc", dueDate: "2026-07-01" })
        .success
    ).toBe(false);
  });

  it("validates messages and announcement audiences", () => {
    expect(messageSchema.safeParse({ recipientId: "u-1", subject: "Hi", body: "Hello" }).success).toBe(true);
    expect(messageSchema.safeParse({ recipientId: "", subject: "Hi", body: "Hello" }).success).toBe(false);
    expect(announcementSchema.safeParse({ title: "Notice", body: "Details", priority: "urgent", pinned: true }).success).toBe(
      true
    );
    expect(announcementAudienceSchema.safeParse(["student", "parent"]).success).toBe(true);
    expect(announcementAudienceSchema.safeParse([]).success).toBe(false);
    expect(announcementAudienceSchema.safeParse(["student", "principal"]).success).toBe(false);
  });
});

describe("school settings", () => {
  it("normalises currency and accepts optional contact fields", () => {
    const parsed = schoolSettingsSchema.parse({
      name: "Maplewood Academy",
      subdomain: "Maplewood",
      email: "",
      phone: "",
      address: "",
      currency: "usd",
    });
    expect(parsed.currency).toBe("USD");
    expect(parsed.subdomain).toBe("maplewood");
    expect(parsed.email).toBe("");
    expect(schoolSettingsSchema.safeParse({ ...parsed, currency: "US" }).success).toBe(false);
    expect(schoolSettingsSchema.safeParse({ ...parsed, email: "bad" }).success).toBe(false);
  });
});
