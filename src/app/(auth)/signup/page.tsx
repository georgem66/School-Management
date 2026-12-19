import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/signup-form";
import { getSession } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = { title: "Create your school" };

export default async function SignupPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");
  return <SignupForm demoMode={isDemoMode()} />;
}
