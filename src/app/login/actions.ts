"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

const SignInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
});

export type SignInState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string };

/**
 * Sends a magic link to the user. The link returns to /auth/callback?code=...
 * which exchanges the code for a session and redirects to /onboarding (if the
 * user has no real username yet) or /.
 */
export async function signInWithMagicLink(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const parsed = SignInSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Invalid email.",
    };
  }

  const supabase = await createClient();

  // Resolve the live origin (handles Vercel preview URLs + reverse proxies).
  const hdrs = await headers();
  const origin =
    hdrs.get("origin") ?? env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      shouldCreateUser: true,
    },
  });

  if (error) {
    return { status: "error", message: error.message };
  }

  return { status: "sent", email: parsed.data.email };
}
