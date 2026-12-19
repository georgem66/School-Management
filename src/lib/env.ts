import type { BackendMode } from "./backend/types";

export function isDemoForced(): boolean {
  const flag = process.env.DEMO_MODE?.trim().toLowerCase();
  return flag === "true" || flag === "1" || flag === "yes";
}

export function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

/**
 * Supabase Mode is used when Supabase env vars are present and Demo Mode
 * is not explicitly forced. Otherwise the app runs in zero-config Demo Mode.
 */
export function getBackendMode(): BackendMode {
  if (isDemoForced()) return "demo";
  return hasSupabaseEnv() ? "supabase" : "demo";
}

export function isDemoMode(): boolean {
  return getBackendMode() === "demo";
}
