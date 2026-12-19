import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/backend/supabase/clients";

const OTP_TYPES = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

/**
 * Handles email confirmation and password-recovery links.
 *
 * Supabase can deliver either a PKCE `code` (after it verifies the email link
 * and redirects back) or a `token_hash` + `type` pair (custom email templates).
 * Both are exchanged for a cookie-backed session before redirecting onward.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeRedirectPath(searchParams.get("next"), "/dashboard");
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  const failure = new URL("/login?error=link", request.nextUrl.origin);

  try {
    const supabase = await createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, request.nextUrl.origin));
      return NextResponse.redirect(failure);
    }

    if (tokenHash && type && OTP_TYPES.has(type)) {
      const { error } = await supabase.auth.verifyOtp({
        type: type as "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "email",
        token_hash: tokenHash,
      });
      if (!error) return NextResponse.redirect(new URL(next, request.nextUrl.origin));
      return NextResponse.redirect(failure);
    }
  } catch {
    return NextResponse.redirect(failure);
  }

  return NextResponse.redirect(failure);
}
