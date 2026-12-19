"use server";

import type { ActionResult } from "../action-types";
import { getRepo } from "../backend";
import {
  accountNameSchema,
  getOptionalString,
  getString,
  schoolSettingsSchema,
} from "../validation";
import { actionError, actionRole, actionSuccess, validationError } from "./helpers";

export async function updateSchoolAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const parsed = schoolSettingsSchema.safeParse({
      name: getString(formData, "name"),
      subdomain: getString(formData, "subdomain").toLowerCase(),
      email: getOptionalString(formData, "email"),
      phone: getOptionalString(formData, "phone"),
      address: getOptionalString(formData, "address"),
      currency: getString(formData, "currency").toUpperCase(),
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const data = parsed.data;
    const repo = getRepo(session);
    await repo.updateSchool({
      name: data.name,
      subdomain: data.subdomain,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address || null,
      currency: data.currency,
    });
    return actionSuccess("School settings saved.");
  } catch (error) {
    return actionError(error);
  }
}

export async function updateOwnNameAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const session = await actionRole();
    const parsed = accountNameSchema.safeParse({
      firstName: getString(formData, "firstName"),
      lastName: getString(formData, "lastName"),
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const repo = getRepo(session);
    await repo.updateOwnName(parsed.data);
    return actionSuccess("Your name has been updated.");
  } catch (error) {
    return actionError(error);
  }
}
