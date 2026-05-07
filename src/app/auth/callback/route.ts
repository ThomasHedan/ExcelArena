import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const PLACEHOLDER_USERNAME = /^u_[0-9a-f]{8}(_\d+)?$/;

/**
 * Magic-link landing endpoint. Supabase issues `?code=...` which we exchange
 * for a session, then redirect to:
 *   - the `next` query param if it points to our origin
 *   - /onboarding if the user still has the placeholder username
 *   - /dashboard otherwise
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requestedNext = url.searchParams.get("next");

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_code", url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error.message)}`, url),
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login?error=no_user", url));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  const needsOnboarding =
    !profile || PLACEHOLDER_USERNAME.test(profile.username);

  // Only allow same-origin `next` redirects to prevent open-redirect abuse.
  const safeNext =
    requestedNext &&
    requestedNext.startsWith("/") &&
    !requestedNext.startsWith("//")
      ? requestedNext
      : null;

  const destination = needsOnboarding ? "/onboarding" : (safeNext ?? "/");
  return NextResponse.redirect(new URL(destination, url));
}
