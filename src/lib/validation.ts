import { z } from "zod";
import { ROLES } from "./backend/types";

/* ── Helpers ────────────────────────────────────────────────── */

export function getString(fd: FormData, key: string): string {
  const value = fd.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function getRawString(fd: FormData, key: string): string {
  const value = fd.get(key);
  return typeof value === "string" ? value : "";
}

export function getOptionalString(fd: FormData, key: string): string | undefined {
  const value = getString(fd, key);
  return value.length ? value : undefined;
}

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form and try again.";
}

/* ── Shared primitives ──────────────────────────────────────── */

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .email("Enter a valid email address")
  .max(254, "Email is too long");

const nameSchema = (label: string) =>
  z.string().trim().min(1, `${label} is required`).max(80, `${label} is too long`);

const optionalEmailSchema = z
  .union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid email address")])
  .optional();

export const subdomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/,
    "Use 3–32 lowercase letters, numbers or hyphens, starting and ending with a letter or number"
  );

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters");

const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date");

const optionalDateStringSchema = z
  .union([z.literal(""), dateStringSchema])
  .optional();

const optionalText = (max: number) => z.string().trim().max(max, `Must be ${max} characters or fewer`).optional();

const scheduleSlotSchema = z.object({
  day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri"]),
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM times in the schedule"),
  end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM times in the schedule"),
});

export const scheduleSchema = z.array(scheduleSlotSchema).max(20);

/* ── Auth ───────────────────────────────────────────────────── */

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(72),
});

export const signupSchema = z
  .object({
    schoolName: nameSchema("School name"),
    subdomain: subdomainSchema,
    firstName: nameSchema("First name"),
    lastName: nameSchema("Last name"),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const onboardingSchema = z.object({
  schoolName: nameSchema("School name"),
  subdomain: subdomainSchema,
  schoolEmail: optionalEmailSchema,
  phone: optionalText(40),
  address: optionalText(300),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code"),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().max(72).optional(),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

/* ── Students & people ──────────────────────────────────────── */

export const studentCreateSchema = z.object({
  firstName: nameSchema("First name"),
  lastName: nameSchema("Last name"),
  email: emailSchema,
  studentNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{2,20}$/, "Use 2–20 letters, numbers or hyphens")
    .optional()
    .or(z.literal("")),
  gradeLevel: z.string().trim().min(1, "Grade level is required").max(40),
  dateOfBirth: optionalDateStringSchema,
  address: optionalText(300),
  guardianMode: z.enum(["none", "existing", "new"]).default("none"),
  parentId: z.string().trim().optional().default(""),
  relationship: optionalText(60),
  guardianFirstName: optionalText(80),
  guardianLastName: optionalText(80),
  guardianEmail: optionalEmailSchema,
});

export const studentUpdateSchema = z.object({
  firstName: nameSchema("First name"),
  lastName: nameSchema("Last name"),
  studentNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{2,20}$/, "Use 2–20 letters, numbers or hyphens"),
  gradeLevel: z.string().trim().min(1, "Grade level is required").max(40),
  dateOfBirth: optionalDateStringSchema,
  address: optionalText(300),
});

export const personCreateSchema = z.object({
  firstName: nameSchema("First name"),
  lastName: nameSchema("Last name"),
  email: emailSchema,
  role: z.enum(["admin", "teacher", "parent"]),
});

export const attachGuardianSchema = z.object({
  studentId: z.string().min(1),
  parentId: z.string().min(1, "Choose a parent or guardian"),
  relationship: optionalText(60),
});

/* ── Classes ────────────────────────────────────────────────── */

export const classSchema = z.object({
  name: nameSchema("Class name").max(100, "Class name is too long"),
  subject: nameSchema("Subject").max(80, "Subject is too long"),
  gradeLevel: z.string().trim().min(1, "Grade level is required").max(40),
  teacherId: z.string().trim().optional().default(""),
  room: optionalText(40),
});

/* ── Assignments ────────────────────────────────────────────── */

export const assignmentSchema = z.object({
  classId: z.string().min(1, "Choose a class"),
  title: z.string().trim().min(2, "Title is required").max(140, "Title is too long"),
  description: optionalText(2000),
  dueDate: z
    .string()
    .trim()
    .min(1, "Due date is required")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Enter a valid due date"),
  totalPoints: z.coerce
    .number({ error: "Points must be a number" })
    .int("Points must be a whole number")
    .min(1, "Points must be at least 1")
    .max(1000, "Points must be 1000 or fewer"),
});

/* ── Attendance ─────────────────────────────────────────────── */

export const attendanceRecordsSchema = z
  .array(
    z.object({
      studentId: z.string().min(1),
      status: z.enum(["present", "absent", "tardy"]),
    })
  )
  .max(500);

export const attendanceSaveSchema = z.object({
  classId: z.string().min(1),
  date: dateStringSchema,
  recordsJson: z.string().min(1, "No attendance records were submitted"),
});

/* ── Fees ───────────────────────────────────────────────────── */

export const feeCreateSchema = z.object({
  studentId: z.string().min(1, "Choose a student"),
  title: z.string().trim().min(2, "Title is required").max(120, "Title is too long"),
  amount: z.coerce
    .number({ error: "Amount must be a number" })
    .positive("Amount must be greater than zero")
    .max(1_000_000, "Amount is too large")
    .refine((v) => Math.round(v * 100) === v * 100, "Use at most two decimal places"),
  dueDate: dateStringSchema,
});

export const feeStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["pending", "paid"]),
});

/* ── Messages & announcements ───────────────────────────────── */

export const messageSchema = z.object({
  recipientId: z.string().min(1, "Choose a recipient"),
  subject: z.string().trim().min(1, "Subject is required").max(140, "Subject is too long"),
  body: z.string().trim().min(1, "Write a message").max(4000, "Message is too long"),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(140, "Title is too long"),
  body: z.string().trim().min(5, "Write the announcement").max(5000, "Announcement is too long"),
  priority: z.enum(["normal", "high", "urgent"]),
  pinned: z.boolean(),
});

export const announcementAudienceSchema = z
  .array(z.enum(ROLES))
  .min(1, "Choose at least one audience");

/* ── School & account ───────────────────────────────────────── */

export const schoolSettingsSchema = z.object({
  name: nameSchema("School name").max(100, "School name is too long"),
  subdomain: subdomainSchema,
  email: optionalEmailSchema,
  phone: optionalText(40),
  address: optionalText(300),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code"),
});

export const accountNameSchema = z.object({
  firstName: nameSchema("First name"),
  lastName: nameSchema("Last name"),
});

export const studentIdsSchema = z.array(z.string().min(1)).max(2000);
