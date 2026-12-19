import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getSession, safeRedirectPath } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";
import { firstParam, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const redirectTo = safeRedirectPath(firstParam(sp.redirectTo), "/dashboard");
  const session = await getSession();
  if (session) redirect(redirectTo);

  const errorCode = firstParam(sp.error);
  const initialError =
    errorCode === "link"
      ? "That confirmation or reset link is invalid or has expired. Request a new one and try again."
      : undefined;

  return <LoginForm demoMode={isDemoMode()} redirectTo={redirectTo} initialError={initialError} />;
}
