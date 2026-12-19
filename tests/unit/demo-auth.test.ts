import { beforeEach, describe, expect, it } from "vitest";
import {
  demoChangePassword,
  demoLogin,
  demoRegisterSchool,
  findDemoProfileByEmail,
  signDemoSession,
  verifyDemoSessionToken,
} from "@/lib/backend/demo/auth";
import { readDb } from "@/lib/backend/demo/store";
import { DEMO_PASSWORD } from "@/lib/backend/types";
import { expectAppError, resetDemo } from "./demo-helpers";

beforeEach(async () => {
  await resetDemo();
});

describe("demo login and sessions", () => {
  it("signs in seeded accounts with the demo password", async () => {
    expect(await demoLogin("admin@demo.com", DEMO_PASSWORD)).toEqual({ userId: "u-admin" });
    expect(await demoLogin("  TEACHER@demo.com ", DEMO_PASSWORD)).toEqual({ userId: "u-teacher" });
    expect(await demoLogin("parent@demo.com", DEMO_PASSWORD)).toEqual({ userId: "u-parent" });
  });

  it("rejects wrong passwords, unknown emails and empty input", async () => {
    expect(await demoLogin("admin@demo.com", "wrong")).toBeNull();
    expect(await demoLogin("nobody@demo.com", DEMO_PASSWORD)).toBeNull();
    expect(await demoLogin("", DEMO_PASSWORD)).toBeNull();
    expect(findDemoProfileByEmail("missing@demo.com")).toBeNull();
  });

  it("round-trips signed session tokens and rejects tampering", async () => {
    const token = await signDemoSession("u-teacher");
    expect(await verifyDemoSessionToken(token)).toBe("u-teacher");

    const tampered = `${token.slice(0, -2)}xx`;
    expect(await verifyDemoSessionToken(tampered)).toBeNull();
    expect(await verifyDemoSessionToken("not-a-jwt")).toBeNull();
    expect(await verifyDemoSessionToken("")).toBeNull();
  });
});

describe("demoRegisterSchool", () => {
  const input = {
    schoolName: "Riverside College",
    subdomain: "riverside",
    firstName: "Ada",
    lastName: "Lovelace",
    email: "Ada@Riverside.example",
    password: "supersecret1",
  };

  it("creates an isolated school and admin account atomically", async () => {
    const before = readDb();
    const schoolsBefore = before.schools.length;
    const profilesBefore = before.profiles.length;

    const { userId, schoolId } = await demoRegisterSchool(input);
    const db = readDb();
    expect(db.schools).toHaveLength(schoolsBefore + 1);
    expect(db.profiles).toHaveLength(profilesBefore + 1);
    const school = db.schools.find((s) => s.id === schoolId)!;
    expect(school).toMatchObject({
      name: "Riverside College",
      subdomain: "riverside",
      currency: "USD",
    });
    const admin = db.profiles.find((p) => p.id === userId)!;
    expect(admin).toMatchObject({
      email: "ada@riverside.example",
      role: "admin",
      schoolId,
      firstName: "Ada",
      lastName: "Lovelace",
    });
    expect(await demoLogin("ada@riverside.example", "supersecret1")).toEqual({ userId });
  });

  it("rejects duplicate emails and subdomains", async () => {
    await demoRegisterSchool(input);
    await expectAppError(
      demoRegisterSchool({ ...input, email: "ADA@riverside.example", subdomain: "another-school" }),
      "CONFLICT",
      "email already exists"
    );
    await expectAppError(
      demoRegisterSchool({ ...input, email: "new@riverside.example", subdomain: "Riverside" }),
      "CONFLICT",
      "subdomain is already taken"
    );
    await expectAppError(
      demoRegisterSchool({ ...input, email: "new@example.com", subdomain: "maplewood" }),
      "CONFLICT",
      "subdomain is already taken"
    );
  });
});

describe("demoChangePassword", () => {
  it("requires the current password before changing it", async () => {
    await expectAppError(
      demoChangePassword("u-student", "not-my-password", "newpassword1"),
      "VALIDATION",
      "current password is incorrect"
    );
    expect(await demoLogin("student@demo.com", DEMO_PASSWORD)).not.toBeNull();
  });

  it("updates the stored hash so only the new password works", async () => {
    await demoChangePassword("u-student", DEMO_PASSWORD, "brand-new-pass");
    expect(await demoLogin("student@demo.com", DEMO_PASSWORD)).toBeNull();
    expect(await demoLogin("student@demo.com", "brand-new-pass")).toEqual({ userId: "u-student" });
    // Other accounts are unaffected.
    expect(await demoLogin("admin@demo.com", DEMO_PASSWORD)).not.toBeNull();
    const logs = readDb().activityLogs.filter((l) => l.action === "account.password_changed");
    expect(logs.some((l) => l.actorId === "u-student")).toBe(true);
  });

  it("rejects unknown users", async () => {
    await expectAppError(demoChangePassword("u-missing", DEMO_PASSWORD, "brand-new-pass"), "UNAUTHORIZED");
  });
});
