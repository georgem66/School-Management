import type { EduRepo, SessionUser } from "./types";
import { createDemoRepo } from "./demo/repo";
import { createSupabaseRepo } from "./supabase/repo";

/**
 * Single place where the runtime backend is chosen.
 * Both implementations satisfy the same `EduRepo` contract and enforce the
 * same authorization matrix; Supabase additionally enforces it with RLS.
 */
export function getRepo(session: SessionUser): EduRepo {
  return session.mode === "demo" ? createDemoRepo(session) : createSupabaseRepo(session);
}

export * from "./types";
