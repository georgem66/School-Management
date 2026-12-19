import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { getSupabaseAuth } from "@/lib/backend/supabase/auth";
import { getBackendMode } from "@/lib/env";

export const metadata: Metadata = { title: "Set up your school" };

export default async function OnboardingPage() {
  if (getBackendMode() === "demo") redirect("/dashboard");

  const { user, session } = await getSupabaseAuth();
  if (!user) redirect("/login");
  if (session) redirect("/dashboard");

  const pending = (user.user_metadata?.pending_school ?? {}) as { name?: string; subdomain?: string };

  return (
    <OnboardingForm
      defaultSchoolName={typeof pending.name === "string" ? pending.name : ""}
      defaultSubdomain={typeof pending.subdomain === "string" ? pending.subdomain : ""}
      email={user.email ?? ""}
    />
  );
}
