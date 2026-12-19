import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getBackendMode } from "./lib/env";

const DEMO_COOKIE_NAME = "edumanage_demo_session";

function redirectToLogin(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("redirectTo", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

/**
 * Guards every `/dashboard/*` request.
 * - Demo Mode: requires the signed demo session cookie (the layout verifies its signature).
 * - Supabase Mode: refreshes the Supabase auth cookies and requires a signed-in user.
 */
export async function proxy(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  if (getBackendMode() === "demo") {
    if (!request.cookies.get(DEMO_COOKIE_NAME)?.value) {
      return redirectToLogin(request);
    }
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey) return redirectToLogin(request);

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return redirectToLogin(request);
  } catch {
    return redirectToLogin(request);
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
