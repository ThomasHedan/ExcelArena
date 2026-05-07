import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SignOutButton } from "@/components/sign-out-button";

type Params = { username: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${username}` };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { username } = await params;
  const supabase = await createClient();

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (error || !profile) notFound();

  const me = await getCurrentUser();
  const isOwner = me?.id === profile.id;

  return (
    <div className="mx-auto w-full max-w-[800px] px-8 py-16">
      <header className="border-border mb-10 flex flex-wrap items-end justify-between gap-6 border-b pb-8">
        <div>
          <span className="text-muted-foreground mb-3 inline-block text-[11px] font-medium tracking-[0.14em] uppercase">
            Profile
          </span>
          <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
            @{profile.username}
          </h1>
          <p className="text-muted-foreground m-0 mt-2 text-sm">
            Joined{" "}
            {new Date(profile.created_at).toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="accent">Level {profile.level}</Badge>
          {profile.role !== "user" && (
            <Badge variant="outline">{profile.role}</Badge>
          )}
          {isOwner && <SignOutButton />}
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <span className="text-muted-foreground font-mono text-xs tracking-[0.14em] uppercase">
            XP
          </span>
          <div className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em]">
            {profile.xp.toLocaleString("en-US").replace(/,/g, " ")}
          </div>
        </Card>
        <Card>
          <span className="text-muted-foreground font-mono text-xs tracking-[0.14em] uppercase">
            Streak
          </span>
          <div className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em]">
            {profile.current_streak}
            <span className="text-muted-foreground font-body ml-1.5 text-base font-normal">
              days
            </span>
          </div>
        </Card>
        <Card>
          <span className="text-muted-foreground font-mono text-xs tracking-[0.14em] uppercase">
            Last solved
          </span>
          <div className="font-display mt-2 text-lg font-medium tracking-[-0.015em]">
            {profile.last_solved_at
              ? new Date(profile.last_solved_at).toLocaleDateString()
              : "—"}
          </div>
        </Card>
      </div>

      <p className="text-muted-foreground mt-10 text-sm">
        Submission history and badges arrive in PR 5.
      </p>
    </div>
  );
}
