import { expect } from "vitest";
import { createDemoRepo } from "@/lib/backend/demo/repo";
import { readDb, resetDemoCacheForTests, resetDemoDb } from "@/lib/backend/demo/store";
import type { SessionUser } from "@/lib/backend/types";
import { isAppError, type ErrorCode } from "@/lib/errors";

export async function resetDemo(): Promise<void> {
  resetDemoCacheForTests();
  await resetDemoDb();
}

export function sessionFor(userId: string): SessionUser {
  const db = readDb();
  const profile = db.profiles.find((p) => p.id === userId);
  if (!profile) throw new Error(`No demo profile ${userId}`);
  const school = db.schools.find((s) => s.id === profile.schoolId);
  if (!school) throw new Error(`No demo school for ${userId}`);
  return {
    id: profile.id,
    email: profile.email,
    firstName: profile.firstName,
    lastName: profile.lastName,
    role: profile.role,
    schoolId: school.id,
    schoolName: school.name,
    schoolSubdomain: school.subdomain,
    schoolCurrency: school.currency,
    mode: "demo",
  };
}

export function repoFor(userId: string) {
  return createDemoRepo(sessionFor(userId));
}

export async function expectAppError(
  promise: Promise<unknown> | (() => Promise<unknown>),
  code: ErrorCode,
  message?: string
): Promise<void> {
  try {
    await (typeof promise === "function" ? promise() : promise);
  } catch (error) {
    expect(isAppError(error), `expected AppError but got ${String(error)}`).toBe(true);
    if (isAppError(error)) {
      expect(error.code).toBe(code);
      if (message) expect(error.message).toContain(message);
    }
    return;
  }
  expect.unreachable(`expected ${code} rejection, but the call resolved`);
}

export const IDS = {
  admin: "u-admin",
  teacher: "u-teacher",
  teacher2: "u-teacher2",
  parent: "u-parent",
  parent2: "u-parent2",
  student: "u-student",
  student2: "u-student2",
  st1: "st-01",
  st2: "st-02",
  st3: "st-03",
  classAlgebra: "c-01",
  classPhysics: "c-02",
  classLiterature: "c-03",
  classPreAlgebra: "c-05",
} as const;
