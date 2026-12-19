"use server";

import type { ActionResult } from "../action-types";
import { getRepo } from "../backend";
import type { CreateStudentResult, GuardianInput } from "../backend/types";
import { Errors } from "../errors";
import {
  attachGuardianSchema,
  firstZodError,
  getOptionalString,
  getString,
  studentCreateSchema,
  studentUpdateSchema,
} from "../validation";
import { actionError, actionRole, actionSuccess, validationError } from "./helpers";

export async function createStudentAction(
  _prevState: ActionResult<CreateStudentResult> | null,
  formData: FormData
): Promise<ActionResult<CreateStudentResult>> {
  try {
    const session = await actionRole("admin");
    const parsed = studentCreateSchema.safeParse({
      firstName: getString(formData, "firstName"),
      lastName: getString(formData, "lastName"),
      email: getString(formData, "email"),
      studentNumber: getString(formData, "studentNumber"),
      gradeLevel: getString(formData, "gradeLevel"),
      dateOfBirth: getString(formData, "dateOfBirth"),
      address: getString(formData, "address"),
      guardianMode: getString(formData, "guardianMode") || "none",
      parentId: getString(formData, "parentId"),
      relationship: getOptionalString(formData, "relationship"),
      guardianFirstName: getOptionalString(formData, "guardianFirstName"),
      guardianLastName: getOptionalString(formData, "guardianLastName"),
      guardianEmail: getString(formData, "guardianEmail") || undefined,
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const data = parsed.data;

    let guardian: GuardianInput | null = null;
    if (data.guardianMode === "existing") {
      if (!data.parentId) throw Errors.validation("Choose a parent or guardian.");
      guardian = { existingParentId: data.parentId, relationship: data.relationship ?? null };
    } else if (data.guardianMode === "new") {
      if (!data.guardianFirstName || !data.guardianLastName) {
        throw Errors.validation("Enter the guardian's first and last name.");
      }
      if (!data.guardianEmail) throw Errors.validation("Enter the guardian's email address.");
      guardian = {
        newParent: {
          firstName: data.guardianFirstName,
          lastName: data.guardianLastName,
          email: data.guardianEmail,
        },
        relationship: data.relationship ?? null,
      };
    }

    const repo = getRepo(session);
    const result = await repo.createStudent({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      studentNumber: data.studentNumber ?? "",
      gradeLevel: data.gradeLevel,
      dateOfBirth: data.dateOfBirth || null,
      address: data.address || null,
      guardian,
    });
    return actionSuccess("Student created.", result);
  } catch (error) {
    return actionError(error);
  }
}

export async function updateStudentAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const id = getString(formData, "id");
    if (!id) return { ok: false, error: "Student not found." };
    const parsed = studentUpdateSchema.safeParse({
      firstName: getString(formData, "firstName"),
      lastName: getString(formData, "lastName"),
      studentNumber: getString(formData, "studentNumber"),
      gradeLevel: getString(formData, "gradeLevel"),
      dateOfBirth: getString(formData, "dateOfBirth"),
      address: getString(formData, "address"),
    });
    if (!parsed.success) return { ok: false, error: firstZodError(parsed.error), fieldErrors: validationError(parsed.error.issues).fieldErrors };
    const data = parsed.data;
    const repo = getRepo(session);
    await repo.updateStudent(id, {
      firstName: data.firstName,
      lastName: data.lastName,
      studentNumber: data.studentNumber,
      gradeLevel: data.gradeLevel,
      dateOfBirth: data.dateOfBirth || null,
      address: data.address || null,
    });
    return actionSuccess("Student updated.");
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteStudentAction(id: string): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const repo = getRepo(session);
    await repo.deleteStudent(id);
    return actionSuccess("Student removed.");
  } catch (error) {
    return actionError(error);
  }
}

export async function attachGuardianAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const parsed = attachGuardianSchema.safeParse({
      studentId: getString(formData, "studentId"),
      parentId: getString(formData, "parentId"),
      relationship: getOptionalString(formData, "relationship"),
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const repo = getRepo(session);
    await repo.attachGuardian(parsed.data.studentId, parsed.data.parentId, parsed.data.relationship ?? null);
    return actionSuccess("Guardian linked.");
  } catch (error) {
    return actionError(error);
  }
}

export async function detachGuardianAction(studentId: string, parentId: string): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const repo = getRepo(session);
    await repo.detachGuardian(studentId, parentId);
    return actionSuccess("Guardian unlinked.");
  } catch (error) {
    return actionError(error);
  }
}
