import { notFound } from "next/navigation";
import { getCurrentUser, type SessionUser } from "./get-current-user";

/**
 * Returns the current user if and only if they have role='admin'.
 * Otherwise calls notFound() — this returns a 404 rather than a redirect
 * so that admin routes are indistinguishable from non-existent ones.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || user.profile.role !== "admin") notFound();
  return user;
}
