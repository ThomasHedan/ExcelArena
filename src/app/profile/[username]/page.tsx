import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DiffTag } from "@/components/ui/diff-tag";
import type { Difficulty } from "@/components/ui/diff-tag";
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

  // Fetch last 10 submissions with puzzle info.
  const { data: submissions } = await supabase
    .from("submissions")
    .select(
      `id, status, score, submitted_at,
       puzzles ( slug, title, difficulty )`,
    )
    .eq("user_id", profile.id)
    .order("submitted_at", { ascending: false })
    .limit(10);

  // Fetch solved puzzles count.
  const { count: solvedCount } = await supabase
    .from("user_puzzle_status")
    .select("*", { count: "exact", head: true })
    .eq("user_id", profile.id)
    .eq("status", "solved");

  return (
    <div className="mx-auto w-full max-w-[900px] px-8 py-16">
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

      {/* Stats strip */}
      <div className="mb-10 grid gap-4 sm:grid-cols-4">
        <Card>
          <span className="text-muted-foreground font-mono text-xs tracking-[0.14em] uppercase">
            XP
          </span>
          <div className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em]">
            {profile.xp.toLocaleString("fr-FR")}
          </div>
        </Card>
        <Card>
          <span className="text-muted-foreground font-mono text-xs tracking-[0.14em] uppercase">
            Level
          </span>
          <div className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em]">
            {profile.level}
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
            Solved
          </span>
          <div className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em]">
            {solvedCount ?? 0}
          </div>
        </Card>
      </div>

      {/* Submission history */}
      <section>
        <h2 className="font-display text-muted-foreground mb-4 text-[11px] font-medium tracking-[0.14em] uppercase">
          Recent submissions
        </h2>
        {!submissions || submissions.length === 0 ? (
          <p className="text-muted-foreground text-sm">No submissions yet.</p>
        ) : (
          <div className="border-border overflow-hidden rounded-[var(--radius-lg)] border">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-border border-b">
                  <th className="text-muted-foreground px-4 py-3 text-left font-medium text-xs">
                    Puzzle
                  </th>
                  <th className="text-muted-foreground px-4 py-3 text-left font-medium text-xs">
                    Difficulty
                  </th>
                  <th className="text-muted-foreground px-4 py-3 text-left font-medium text-xs">
                    Status
                  </th>
                  <th className="text-muted-foreground px-4 py-3 text-right font-medium text-xs">
                    Score
                  </th>
                  <th className="text-muted-foreground px-4 py-3 text-right font-medium text-xs">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((sub) => {
                  const puzzle = Array.isArray(sub.puzzles)
                    ? sub.puzzles[0]
                    : sub.puzzles;
                  return (
                    <tr
                      key={sub.id}
                      className="border-border border-b last:border-0"
                    >
                      <td className="px-4 py-3">
                        {puzzle ? (
                          <Link
                            href={`/puzzles/${puzzle.slug}`}
                            className="hover:text-foreground text-foreground font-medium no-underline hover:underline"
                          >
                            {puzzle.title}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {puzzle ? (
                          <DiffTag
                            difficulty={puzzle.difficulty as Difficulty}
                          />
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={sub.status} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs">
                        {sub.score != null ? `+${sub.score}` : "—"}
                      </td>
                      <td className="text-muted-foreground px-4 py-3 text-right font-mono text-xs">
                        {new Date(sub.submitted_at).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "accepted") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] px-2 py-0.5 font-mono text-[11px] text-[var(--accent)]">
        accepted
      </span>
    );
  }
  if (status === "wrong_answer") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626]/10 px-2 py-0.5 font-mono text-[11px] text-[#DC2626]">
        wrong answer
      </span>
    );
  }
  return (
    <span className="text-muted-foreground inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px]">
      {status}
    </span>
  );
}
