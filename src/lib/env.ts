import { z } from "zod";

/**
 * Validates and exposes typed env vars. Imported by code that runs on the
 * server (or by Next.js at build time). Public values are also accessible
 * client-side because they are prefixed `NEXT_PUBLIC_`.
 */

const PublicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  NEXT_PUBLIC_SITE_URL: z.string().url(),
});

const ServerSchema = PublicSchema.extend({
  // service role is server-only — never read on the client
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
});

function readEnv() {
  // We don't deconstruct `process.env` because Next.js inlines references at
  // build time. Direct access lets the bundler do the right thing.
  return {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

const isServer = typeof window === "undefined";
const parsed = isServer
  ? ServerSchema.safeParse(readEnv())
  : PublicSchema.safeParse(readEnv());

if (!parsed.success) {
  // Throwing at import time gives a clear stack trace in dev/build.
  const issues = parsed.error.issues
    .map((i) => `  · ${i.path.join(".")}: ${i.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables:\n${issues}`);
}

export const env = parsed.data;
