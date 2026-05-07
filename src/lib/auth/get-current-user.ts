import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/supabase/database.types";

export type SessionUser = {
  id: string;
  email: string | null;
  profile: Profile;
};

/**
 * Loads the authenticated user (auth.users + profiles row).
 * Cached per-request via React's `cache()`, so the layout, page, and
 * Server Components all share the same lookup.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;

  return {
    id: user.id,
    email: user.email ?? null,
    profile,
  };
});
