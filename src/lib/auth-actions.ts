"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthFormState } from "./action-types";
import { getSession, safeRedirectPath } from "./auth";
import { getBackendMode } from "./env";
import {
  changePasswordSchema,
  firstZodError,
  forgotPasswordSchema,
  getRawString,
  getString,
  loginSchema,
  onboardingSchema,
  resetPasswordSchema,
  signupSchema,
} from "./validation";
import {
  DEMO_COOKIE_NAME,
  demoChangePassword,
  demoLogin,
  demoRegisterSchool,
  signDemoSession,
} from "./backend/demo/auth";
import {
  createSupabaseServerClient,
} from "./backend/supabase/clients";
import { getSupabaseAuth } from "./backend/supabase/auth";
import { isAppError } from "./errors";

const DEMO_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

async function isSecureRequest(): Promise<boolean> {
  if (process.env.COOKIE_SECURE === "true") return true;
  const h = await headers();
  return h.get("x-forwarded-proto") === "https";
}

async function setDemoCookie(userId: string): Promise<void> {
  const token = await signDemoSession(userId);
  const store = await cookies();
  store.set(DEMO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await isSecureRequest(),
    path: "/",
    maxAge: DEMO_COOKIE_MAX_AGE,
  });
}

async function requestOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function friendlyRpcError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("subdomain")) {
    return "That school subdomain is already taken. Please choose another one.";
  }
  if (lower.includes("already belongs")) {
    return "This account already belongs to a school.";
  }
  if (lower.includes("signed in")) {
    return "Your session has expired. Please sign in and try again.";
  }
  return "We could not finish setting up your school. Please check the details and try again.";
}

/* ── Sign in ────────────────────────────────────────────────── */

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: getString(formData, "email"),
    password: getRawString(formData, "password"),
  });
  if (!parsed.success) return { error: firstZodError(parsed.error) };
  const { email, password } = parsed.data;
  const redirectTo = safeRedirectPath(getString(formData, "redirectTo"), "/dashboard");

  if (getBackendMode() === "demo") {
    let userId: string | null = null;
    try {
      const result = await demoLogin(email, password);
      userId = result?.userId ?? null;
    } catch {
      return { error: "We could not sign you in right now. Please try again." };
    }
    if (!userId) return { error: "That email and password don't match. Please try again." };
    await setDemoCookie(userId);
    redirect(redirectTo);
  }

  let destination = redirectTo;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return { error: "That email and password don't match. Please try again." };
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", data.user.id)
      .maybeSingle();
    if (!profile) destination = "/onboarding";
  } catch (error) {
    if (isAppError(error)) return { error: error.message };
    return { error: "We could not sign you in right now. Please try again." };
  }
  redirect(destination);
}

/* ── Sign out ───────────────────────────────────────────────── */

export async function logoutAction(): Promise<void> {
  if (getBackendMode() === "demo") {
    const store = await cookies();
    store.delete(DEMO_COOKIE_NAME);
  } else {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Even if Supabase is unreachable, clear the local cookies below.
      const store = await cookies();
      for (const cookie of store.getAll()) {
        if (cookie.name.startsWith("sb-")) store.delete(cookie.name);
      }
    }
  }
  redirect("/login");
}

/* ── School registration (signup) ───────────────────────────── */

export async function signupAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = signupSchema.safeParse({
    schoolName: getString(formData, "schoolName"),
    subdomain: getString(formData, "subdomain").toLowerCase(),
    firstName: getString(formData, "firstName"),
    lastName: getString(formData, "lastName"),
    email: getString(formData, "email"),
    password: getRawString(formData, "password"),
    confirmPassword: getRawString(formData, "confirmPassword"),
  });
  if (!parsed.success) return { error: firstZodError(parsed.error) };
  const data = parsed.data;

  if (getBackendMode() === "demo") {
    let userId: string | null = null;
    try {
      const result = await demoRegisterSchool({
        schoolName: data.schoolName,
        subdomain: data.subdomain,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
      });
      userId = result.userId;
    } catch (error) {
      if (isAppError(error)) return { error: error.message };
      return { error: "We could not create your school right now. Please try again." };
    }
    await setDemoCookie(userId);
    redirect("/dashboard");
  }

  type Outcome = { type: "error"; error: string } | { type: "confirm" } | { type: "done" };
  let outcome: Outcome;
  try {
    const supabase = await createSupabaseServerClient();
    const origin = await requestOrigin();
    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
        data: {
          first_name: data.firstName,
          last_name: data.lastName,
          role: "admin",
          pending_school: { name: data.schoolName, subdomain: data.subdomain },
        },
      },
    });
    if (error) {
      outcome = {
        type: "error",
        error: /already|registered|exists/i.test(error.message)
          ? "An account with this email already exists. Try signing in instead."
          : "We could not create your account. Please check the details and try again.",
      };
    } else if (authData.session && authData.user) {
      const { error: rpcError } = await supabase.rpc("register_school", {
        p_name: data.schoolName,
        p_subdomain: data.subdomain,
        p_email: null,
        p_phone: null,
        p_address: null,
        p_currency: "USD",
      });
      outcome = rpcError
        ? { type: "error", error: friendlyRpcError(rpcError.message) }
        : { type: "done" };
    } else {
      outcome = { type: "confirm" };
    }
  } catch {
    outcome = { type: "error", error: "We could not reach the authentication service. Please try again." };
  }

  if (outcome.type === "error") return { error: outcome.error };
  if (outcome.type === "confirm") {
    return {
      notice:
        "Account created. Check your inbox for a confirmation link, then sign in to finish setting up your school.",
    };
  }
  redirect("/dashboard");
}

/* ── Onboarding (finish school setup after email confirmation) ─ */

export async function onboardingAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  if (getBackendMode() === "demo") redirect("/dashboard");

  const parsed = onboardingSchema.safeParse({
    schoolName: getString(formData, "schoolName"),
    subdomain: getString(formData, "subdomain").toLowerCase(),
    schoolEmail: getString(formData, "schoolEmail"),
    phone: getString(formData, "phone"),
    address: getString(formData, "address"),
    currency: getString(formData, "currency").toUpperCase(),
  });
  if (!parsed.success) return { error: firstZodError(parsed.error) };
  const data = parsed.data;

  let failure: string | null = null;
  let signedIn = false;
  try {
    const { user, session } = await getSupabaseAuth();
    if (!user) {
      failure = "Your session has expired. Please sign in again.";
    } else if (session) {
      signedIn = true;
    } else {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.rpc("register_school", {
        p_name: data.schoolName,
        p_subdomain: data.subdomain,
        p_email: data.schoolEmail || null,
        p_phone: data.phone || null,
        p_address: data.address || null,
        p_currency: data.currency,
      });
      if (error) failure = friendlyRpcError(error.message);
      else signedIn = true;
    }
  } catch {
    failure = "We could not reach the server. Please try again.";
  }

  if (failure) return { error: failure };
  if (signedIn) redirect("/dashboard");
  return { error: "We could not set up your school. Please try again." };
}

/* ── Password reset (request + complete) ────────────────────── */

export async function forgotPasswordAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: getString(formData, "email") });
  if (!parsed.success) return { error: firstZodError(parsed.error) };
  const notice =
    "If an account exists for that email, we've sent instructions for resetting your password. Check your inbox and spam folder.";

  if (getBackendMode() === "demo") {
    return {
      notice:
        "Demo Mode does not send email. Use one of the demo accounts on the sign-in page, or sign in and change your password from Account.",
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const origin = await requestOrigin();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${origin}/auth/confirm?next=/reset-password`,
    });
  } catch {
    // Never reveal whether an email exists or whether delivery failed.
  }
  return { notice };
}

export async function resetPasswordAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: getRawString(formData, "password"),
    confirmPassword: getRawString(formData, "confirmPassword"),
  });
  if (!parsed.success) return { error: firstZodError(parsed.error) };

  if (getBackendMode() === "demo") {
    return { error: "Password resets are handled from your Account page in Demo Mode." };
  }

  let failure: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      failure = "Your reset link has expired or is invalid. Request a new one from the forgot password page.";
    } else {
      const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
      if (error) failure = "We could not update your password. Your new password may be too weak.";
    }
  } catch {
    failure = "We could not update your password right now. Please try again.";
  }
  if (failure) return { error: failure };
  redirect("/dashboard");
}

/* ── Change password (from Account) ─────────────────────────── */

export async function changePasswordAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: getRawString(formData, "currentPassword") || undefined,
    newPassword: getRawString(formData, "newPassword"),
    confirmPassword: getRawString(formData, "confirmPassword"),
  });
  if (!parsed.success) return { error: firstZodError(parsed.error) };
  const { currentPassword, newPassword } = parsed.data;
  if (!currentPassword) return { error: "Enter your current password." };

  if (getBackendMode() === "demo") {
    const current = await getSession();
    if (!current) return { error: "You need to sign in to continue." };
    try {
      await demoChangePassword(current.id, currentPassword, newPassword);
    } catch (error) {
      if (isAppError(error)) return { error: error.message };
      return { error: "We could not update your password. Please try again." };
    }
    return { notice: "Password updated. Use your new password next time you sign in." };
  }

  let failure: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email) {
      failure = "You need to sign in to continue.";
    } else {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (verifyError) {
        failure = "Your current password is incorrect.";
      } else {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) failure = "We could not update your password. Choose a stronger password and try again.";
      }
    }
  } catch {
    failure = "We could not update your password right now. Please try again.";
  }
  if (failure) return { error: failure };
  return { notice: "Password updated. Use your new password next time you sign in." };
}
