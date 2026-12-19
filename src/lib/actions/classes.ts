"use server";

import type { ActionResult } from "../action-types";
import { getRepo } from "../backend";
import type { AttendanceStatus } from "../backend/types";
import {
  attendanceRecordsSchema,
  attendanceSaveSchema,
  classSchema,
  getOptionalString,
  getString,
  scheduleSchema,
  studentIdsSchema,
} from "../validation";
import { actionError, actionRole, actionSuccess, parseJson, validationError } from "./helpers";

function readClassForm(formData: FormData, issues: { path: (string | number)[]; message: string }[]) {
  const parsed = classSchema.safeParse({
    name: getString(formData, "name"),
    subject: getString(formData, "subject"),
    gradeLevel: getString(formData, "gradeLevel"),
    teacherId: getString(formData, "teacherId"),
    room: getOptionalString(formData, "room"),
  });
  if (!parsed.success) {
    issues.push(...parsed.error.issues.map((i) => ({ path: i.path.map(String), message: i.message })));
    return null;
  }
  const rawSchedule = getString(formData, "scheduleJson") || "[]";
  const scheduleParsed = scheduleSchema.safeParse(parseJson(rawSchedule));
  if (!scheduleParsed.success) {
    issues.push({ path: ["schedule"], message: "Add a valid schedule (or leave it empty)." });
    return null;
  }
  for (const slot of scheduleParsed.data) {
    if (slot.end <= slot.start) {
      issues.push({ path: ["schedule"], message: `${slot.day}: end time must be after start time.` });
      return null;
    }
  }
  return {
    name: parsed.data.name,
    subject: parsed.data.subject,
    gradeLevel: parsed.data.gradeLevel,
    teacherId: parsed.data.teacherId || null,
    room: parsed.data.room || null,
    schedule: scheduleParsed.data,
  };
}

export async function createClassAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await actionRole("admin");
    const issues: { path: (string | number)[]; message: string }[] = [];
    const input = readClassForm(formData, issues);
    if (!input) return validationError(issues);
    const repo = getRepo(session);
    const result = await repo.createClass(input);
    return actionSuccess("Class created.", result);
  } catch (error) {
    return actionError(error);
  }
}

export async function updateClassAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const id = getString(formData, "id");
    if (!id) return { ok: false, error: "Class not found." };
    const issues: { path: (string | number)[]; message: string }[] = [];
    const input = readClassForm(formData, issues);
    if (!input) return validationError(issues);
    const repo = getRepo(session);
    await repo.updateClass(id, input);
    return actionSuccess("Class updated.");
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteClassAction(id: string): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const repo = getRepo(session);
    await repo.deleteClass(id);
    return actionSuccess("Class removed.");
  } catch (error) {
    return actionError(error);
  }
}

export async function setClassStudentsAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const classId = getString(formData, "classId");
    if (!classId) return { ok: false, error: "Class not found." };
    const raw = formData
      .getAll("studentIds")
      .filter((value): value is string => typeof value === "string" && value.length > 0);
    const parsed = studentIdsSchema.safeParse(raw);
    if (!parsed.success) return validationError(parsed.error.issues);
    const repo = getRepo(session);
    await repo.setClassStudents(classId, [...new Set(parsed.data)]);
    return actionSuccess("Roster updated.");
  } catch (error) {
    return actionError(error);
  }
}

export async function saveAttendanceAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await actionRole("admin", "teacher");
    const parsed = attendanceSaveSchema.safeParse({
      classId: getString(formData, "classId"),
      date: getString(formData, "date"),
      recordsJson: getString(formData, "recordsJson"),
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const recordsParsed = attendanceRecordsSchema.safeParse(parseJson(parsed.data.recordsJson));
    if (!recordsParsed.success) return validationError(recordsParsed.error.issues);
    const records = recordsParsed.data as { studentId: string; status: AttendanceStatus }[];
    if (records.length === 0) return { ok: false, error: "Mark at least one student before saving." };
    const repo = getRepo(session);
    await repo.saveAttendance(parsed.data.classId, parsed.data.date, records);
    return actionSuccess("Attendance saved.");
  } catch (error) {
    return actionError(error);
  }
}
