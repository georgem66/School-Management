"use server";

import type { ActionResult } from "../action-types";
import { getRepo } from "../backend";
import type { PersonView } from "../backend/types";
import { getString, personCreateSchema } from "../validation";
import { actionError, actionRole, actionSuccess, validationError } from "./helpers";

export interface CreatePersonResult {
  person: PersonView;
  tempPassword: string;
}

export async function createPersonAction(
  _prevState: ActionResult<CreatePersonResult> | null,
  formData: FormData
): Promise<ActionResult<CreatePersonResult>> {
  try {
    const session = await actionRole("admin");
    const parsed = personCreateSchema.safeParse({
      firstName: getString(formData, "firstName"),
      lastName: getString(formData, "lastName"),
      email: getString(formData, "email"),
      role: getString(formData, "role"),
    });
    if (!parsed.success) return validationError(parsed.error.issues);
    const repo = getRepo(session);
    const result = await repo.createPerson(parsed.data);
    return actionSuccess("Person added.", result);
  } catch (error) {
    return actionError(error);
  }
}

export async function deletePersonAction(id: string): Promise<ActionResult> {
  try {
    const session = await actionRole("admin");
    const repo = getRepo(session);
    await repo.deletePerson(id);
    return actionSuccess("Person removed.");
  } catch (error) {
    return actionError(error);
  }
}
