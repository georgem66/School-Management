import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, SessionUser } from "./backend/types";
import { DEMO_COOKIE_NAME, verifyDemoSessionToken } from "./backend/demo/auth";
import { readDb } from "./backend/demo/store";
import { getSupabaseAuth } from "./backend/supabase/auth";
import { getBackendMode } from "./env";

/**
 * Resolves the current session from the mode-appropriate source.
 * Returns null when nobody is signed in (or the account has no school yet).
 */
export async function getSession(): Promise<SessionUser | null> {
  if (getBackendMode() === "demo") {
    const store = await cookies();
    const token = store.get(DEMO_COOKIE_NAME)?.value;
    if (!token) return null;
    const userId = await verifyDemoSessionToken(token);
    if (!userId) return null;
    const db = readDb();
    const profile = db.profiles.find((p) => p.id === userId);
    if (!profile) return null;
    const school = db.schools.find((s) => s.id === profile.schoolId);
    if (!school) return null;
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

  const { session } = await getSupabaseAuth();
  return session;
}

/** For pages/layouts: sends unauthenticated visitors to the sign-in page. */
export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** For admin-only pages (and similar): redirects unauthorized roles to the dashboard. */
export async function requireRolePage(...roles: Role[]): Promise<SessionUser> {
  const session = await requireSession();
  if (!roles.includes(session.role)) redirect("/dashboard?denied=1");
  return session;
}

/** Only allows same-origin, absolute-path redirect targets. */
export function safeRedirectPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
