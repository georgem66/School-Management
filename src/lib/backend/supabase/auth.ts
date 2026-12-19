import type { User } from "@supabase/supabase-js";
import type { Role, SessionUser } from "../types";
import { createSupabaseServerClient } from "./clients";

export interface SupabaseAuthState {
  user: User | null;
  session: SessionUser | null;
}

/**
 * Resolves the signed-in Supabase user and their school profile.
 * Returns `{ user, session: null }` when the account exists in auth.users
 * but has not yet registered/joined a school (onboarding required).
 */
export async function getSupabaseAuth(): Promise<SupabaseAuthState> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return { user: null, session: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, school_id, email, first_name, last_name, role, schools(name, subdomain, currency)")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return { user, session: null };
  const schoolRaw = (profile as { schools?: unknown }).schools;
  const school = (Array.isArray(schoolRaw) ? schoolRaw[0] : schoolRaw) as
    | { name: string; subdomain: string; currency: string }
    | undefined;
  if (!school) return { user, session: null };

  return {
    user,
    session: {
      id: profile.id,
      email: profile.email,
      firstName: profile.first_name,
      lastName: profile.last_name,
      role: profile.role as Role,
      schoolId: profile.school_id,
      schoolName: school.name,
      schoolSubdomain: school.subdomain,
      schoolCurrency: school.currency,
      mode: "supabase",
    },
  };
}
