"use server";

import type { ActionResult } from "../action-types";
import { getRepo } from "../backend";
import { assignmentSchema, getOptionalString, getString } from "../validation";
import { actionError, actionRole, actionSuccess, validationError } from "./helpers";

function readAssignmentForm(formData: FormData) {
  return assignmentSchema.safeParse({
    classId: getString(formData, "classId"),
    title: getString(formData, "title"),
    description: getOptionalString(formData, "description"),
    dueDate: getString(formData, "dueDate"),
    totalPoints: getString(formData, "totalPoints"),
  });
}

export async function createAssignmentAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await actionRole("admin", "teacher");
    const parsed = readAssignmentForm(formData);
    if (!parsed.success) return validationError(parsed.error.issues);
    const data = parsed.data;
    const repo = getRepo(session);
    const result = await repo.createAssignment({
      classId: data.classId,
      title: data.title,
      description: data.description ?? "",
      dueDate: new Date(data.dueDate).toISOString(),
      totalPoints: data.totalPoints,
    });
    return actionSuccess("Assignment created.", result);
  } catch (error) {
    return actionError(error);
  }
}

export async function updateAssignmentAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await actionRole("admin", "teacher");
    const id = getString(formData, "id");
    if (!id) return { ok: false, error: "Assignment not found." };
    const parsed = readAssignmentForm(formData);
    if (!parsed.success) return validationError(parsed.error.issues);
    const data = parsed.data;
    const repo = getRepo(session);
    await repo.updateAssignment(id, {
      classId: data.classId,
      title: data.title,
      description: data.description ?? "",
      dueDate: new Date(data.dueDate).toISOString(),
      totalPoints: data.totalPoints,
    });
    return actionSuccess("Assignment updated.");
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteAssignmentAction(id: string): Promise<ActionResult> {
  try {
    const session = await actionRole("admin", "teacher");
    const repo = getRepo(session);
    await repo.deleteAssignment(id);
    return actionSuccess("Assignment removed.");
  } catch (error) {
    return actionError(error);
  }
}
