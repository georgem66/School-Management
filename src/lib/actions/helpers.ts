import { revalidatePath } from "next/cache";
import type { ActionResult } from "../action-types";
import { getSession } from "../auth";
import type { Role, SessionUser } from "../backend/types";
import { Errors, isAppError } from "../errors";

/** For server actions: returns the session or throws an UNAUTHORIZED AppError. */
export async function actionSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw Errors.unauthorized();
  return session;
}

/** For server actions: requires one of the given roles (empty = any signed-in role). */
export async function actionRole(...roles: Role[]): Promise<SessionUser> {
  const session = await actionSession();
  if (roles.length > 0 && !roles.includes(session.role)) throw Errors.forbidden();
  return session;
}

export interface IssueLike {
  path: readonly PropertyKey[];
  message: string;
}

export function validationError(issues: readonly IssueLike[]): {
  ok: false;
  error: string;
  fieldErrors: Record<string, string[]>;
} {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.length ? String(issue.path[0]) : "form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return {
    ok: false,
    error: issues[0]?.message ?? "Please check the form and try again.",
    fieldErrors,
  };
}

/** Converts thrown errors into `ActionResult` failures; never swallows Next.js redirects. */
export function actionError(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (isAppError(error)) {
    return { ok: false as const, error: error.message };
  }
  const digest = (error as { digest?: unknown } | null)?.digest;
  if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw error;
  console.error("[action] unexpected error:", error);
  return { ok: false as const, error: fallback };
}

/** Marks dashboard data stale and returns a success result. */
export function actionSuccess<T = undefined>(message: string, data?: T): ActionResult<T> {
  revalidatePath("/dashboard", "layout");
  return data === undefined ? { ok: true, message } : { ok: true, data, message };
}

/** Validates a JSON string against a zod schema without throwing. */
export function parseJson(raw: string): unknown | undefined {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
