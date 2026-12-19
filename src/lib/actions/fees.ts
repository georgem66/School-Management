"use server";

import type { ActionResult } from "../action-types";
import { getRepo } from "../backend";
import { feeCreateSchema, feeStatusSchema, getString } from "../validation";
import { actionError, actionRole, actionSuccess, validationError } from "./helpers";

export async function createFeeAction(
  _prevState: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await actionRole("admin");
    const parsed = feeCreateSchema.safeParse({
      studentId: getString(formData, "studentId"),
      title: getString(formData, "title"),
      amount: getString(formData, "amount"),
      dueDate: getString(formData, "dueDate"),
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const repo = getRepo(session);
    const result = await repo.createFee(parsed.data);
    return actionSuccess("Fee assigned.", result);
  } catch (error) {
    return actionError(error);
  }
}

export async function setFeeStatusAction(id: string, status: "pending" | "paid"): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const parsed = feeStatusSchema.safeParse({ id, status });
    if (!parsed.success) return validationError(parsed.error.issues);
    const repo = getRepo(session);
    await repo.setFeeStatus(parsed.data.id, parsed.data.status);
    return actionSuccess(parsed.data.status === "paid" ? "Fee marked as paid." : "Fee marked as pending.");
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteFeeAction(id: string): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const repo = getRepo(session);
    await repo.deleteFee(id);
    return actionSuccess("Fee removed.");
  } catch (error) {
    return actionError(error);
  }
}
