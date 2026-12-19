import { SignJWT, jwtVerify } from "jose";
import { Errors } from "../../errors";
import { hashPassword, verifyPassword } from "./passwords";
import { DEMO_SCHOOL_ID, type ProfileRow } from "./seed";
import { mutateDb, readDb } from "./store";
import type { Role, School } from "../types";

export const DEMO_COOKIE_NAME = "edumanage_demo_session";
const SESSION_DAYS = 7;

function secretKey(): Uint8Array {
  const secret =
    process.env.DEMO_SESSION_SECRET || "edumanage-demo-session-secret-change-me-in-production";
  return new TextEncoder().encode(secret);
}

export async function signDemoSession(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function verifyDemoSessionToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function findDemoProfileByEmail(email: string): ProfileRow | null {
  const db = readDb();
  return db.profiles.find((p) => p.email.toLowerCase() === email.trim().toLowerCase()) ?? null;
}

export async function demoLogin(email: string, password: string): Promise<{ userId: string } | null> {
  const profile = findDemoProfileByEmail(email);
  if (!profile) return null;
  if (!verifyPassword(password, profile.passwordHash)) return null;
  return { userId: profile.id };
}

export interface DemoRegisterInput {
  schoolName: string;
  subdomain: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  schoolEmail?: string | null;
  phone?: string | null;
  address?: string | null;
  currency?: string;
}

export async function demoRegisterSchool(input: DemoRegisterInput): Promise<{ userId: string; schoolId: string }> {
  const email = input.email.trim().toLowerCase();
  const subdomain = input.subdomain.trim().toLowerCase();

  return mutateDb((db) => {
    if (db.profiles.some((p) => p.email.toLowerCase() === email)) {
      throw Errors.conflict("An account with this email already exists. Try signing in instead.");
    }
    if (db.schools.some((s) => s.subdomain === subdomain)) {
      throw Errors.conflict("That school subdomain is already taken. Please choose another.");
    }
    const now = new Date().toISOString();
    const school: School = {
      id: crypto.randomUUID(),
      name: input.schoolName.trim(),
      subdomain,
      email: input.schoolEmail?.trim() || null,
      phone: input.phone?.trim() || null,
      address: input.address?.trim() || null,
      currency: (input.currency || "USD").toUpperCase(),
      timezone: "UTC",
      createdAt: now,
    };
    db.schools.push(school);
    const profile: ProfileRow = {
      id: crypto.randomUUID(),
      schoolId: school.id,
      email,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      role: "admin",
      passwordHash: hashPassword(input.password),
      createdAt: now,
    };
    db.profiles.push(profile);
    db.activityLogs.push({
      id: crypto.randomUUID(),
      schoolId: school.id,
      actorId: profile.id,
      action: "school.registered",
      entity: "school",
      entityId: school.id,
      summary: `Registered ${school.name}`,
      createdAt: now,
    });
    return { userId: profile.id, schoolId: school.id };
  });
}

export async function demoChangePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await mutateDb((db) => {
    const profile = db.profiles.find((p) => p.id === userId);
    if (!profile) throw Errors.unauthorized();
    if (!verifyPassword(currentPassword, profile.passwordHash)) {
      throw Errors.validation("Your current password is incorrect.");
    }
    profile.passwordHash = hashPassword(newPassword);
    db.activityLogs.push({
      id: crypto.randomUUID(),
      schoolId: profile.schoolId,
      actorId: profile.id,
      action: "account.password_changed",
      entity: "profile",
      entityId: profile.id,
      summary: "Changed account password",
      createdAt: new Date().toISOString(),
    });
  });
}

export function demoRoleHome(role: Role): string {
  // All roles share the same dashboard shell; kept as a helper for future role landing pages.
  return role ? "/dashboard" : "/dashboard";
}

export const DEFAULT_DEMO_SCHOOL_ID = DEMO_SCHOOL_ID;
