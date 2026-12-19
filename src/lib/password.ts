import { randomBytes, randomInt } from "node:crypto";

const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";

function pick(chars: string, count: number): string[] {
  return Array.from({ length: count }, () => chars[randomInt(chars.length)]);
}

/** Generates a readable 12-character temporary password with mixed character classes. */
export function generateTempPassword(): string {
  const raw = [...pick(UPPER, 3), ...pick(LOWER, 5), ...pick(DIGITS, 4)];
  // Fisher–Yates shuffle using cryptographic randomness.
  for (let i = raw.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw.join("");
}

/** Generates a short random suffix suitable for student numbers / ids. */
export function randomDigits(length = 4): string {
  return Array.from({ length }, () => randomInt(10)).join("");
}

/** Generates a URL-safe random token (used for salts etc.). */
export function randomToken(bytes = 16): string {
  return randomBytes(bytes).toString("hex");
}
