import { describe, expect, it } from "vitest";
import { generateTempPassword, randomDigits, randomToken } from "@/lib/password";
import { hashPassword, verifyPassword } from "@/lib/backend/demo/passwords";

describe("demo password hashing", () => {
  it("produces salted scrypt hashes that verify", () => {
    const a = hashPassword("demo1234");
    const b = hashPassword("demo1234");
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f]{32}:[0-9a-f]{64}$/);
    expect(verifyPassword("demo1234", a)).toBe(true);
    expect(verifyPassword("wrong-password", a)).toBe(false);
  });

  it("is deterministic when a salt is supplied", () => {
    const first = hashPassword("demo1234", "fixed-salt");
    const second = hashPassword("demo1234", "fixed-salt");
    expect(first).toBe(second);
    expect(verifyPassword("demo1234", first)).toBe(true);
  });

  it("rejects malformed stored hashes", () => {
    expect(verifyPassword("demo1234", "")).toBe(false);
    expect(verifyPassword("demo1234", "only-salt")).toBe(false);
    expect(verifyPassword("demo1234", "salt:not-hex")).toBe(false);
    expect(verifyPassword("demo1234", "salt:abcd")).toBe(false);
  });
});

describe("temporary credential generators", () => {
  it("creates 12-character passwords with mixed character classes", () => {
    for (let i = 0; i < 25; i++) {
      const password = generateTempPassword();
      expect(password).toHaveLength(12);
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/[0-9]/);
      // Ambiguous characters are excluded on purpose.
      expect(password).not.toMatch(/[O0Il1]/);
    }
  });

  it("generates numeric and hex tokens", () => {
    expect(randomDigits()).toMatch(/^\d{4}$/);
    expect(randomDigits(6)).toMatch(/^\d{6}$/);
    expect(randomToken()).toMatch(/^[0-9a-f]{32}$/);
    expect(randomToken(8)).toMatch(/^[0-9a-f]{16}$/);
  });
});
