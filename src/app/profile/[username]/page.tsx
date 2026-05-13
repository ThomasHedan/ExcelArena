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
import { ActivityHeatmap } from "@/components/profile/activity-heatmap";
import { DifficultyBreakdown } from "@/components/profile/difficulty-breakdown";
import { XPCurve } from "@/components/profile/xp-curve";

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

  // 90-day window — used for both the activity heatmap and the XP curve.
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setUTCDate(ninetyDaysAgo.getUTCDate() - 89);
  const { data: recentAccepted } = await supabase
    .from("submissions")
    .select("submitted_at, score")
    .eq("user_id", profile.id)
    .eq("status", "accepted")
    .gte("submitted_at", ninetyDaysAgo.toISOString())
    .order("submitted_at", { ascending: true });

  // Difficulty breakdown: full published catalog + this user's solved set,
  // both projected down to just the difficulty bucket.
  const [{ data: publishedRows }, { data: solvedRows }] = await Promise.all([
    supabase
      .from("puzzles")
      .select("difficulty")
      .eq("is_published", true),
    supabase
      .from("user_puzzle_status")
      .select("puzzles ( difficulty )")
      .eq("user_id", profile.id)
      .eq("status", "solved"),
  ]);
  const solvedDifficulties: { difficulty: string }[] = (solvedRows ?? [])
    .map((row) => {
      const p = row.puzzles as
        | { difficulty?: string }
        | { difficulty?: string }[]
        | null;
      const d = Array.isArray(p) ? p[0]?.difficulty : p?.difficulty;
      return d ? { difficulty: d } : null;
    })
    .filter((x): x is { difficulty: string } => x !== null);

  // Badges catalog + this user's awards.
  const [{ data: catalog }, { data: userBadgesRaw }] = await Promise.all([
    supabase
      .from("badges")
      .select("slug, name, description, icon")
      .order("created_at", { ascending: true }),
    supabase
      .from("user_badges")
      .select("awarded_at, badges ( slug )")
      .eq("user_id", profile.id),
  ]);

  const awardedAtBySlug = new Map<string, string>();
  for (const row of userBadgesRaw ?? []) {
    const b = row.badges as { slug?: string } | { slug?: string }[] | null;
    const slug = Array.isArray(b) ? b[0]?.slug : b?.slug;
    if (slug) awardedAtBySlug.set(slug, row.awarded_at);
  }
  const unlockedCount = awardedAtBySlug.size;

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

      {/* Activity heatmap */}
      <ActivityHeatmap
        timestamps={(recentAccepted ?? []).map((r) => r.submitted_at)}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <DifficultyBreakdown
          allPublished={publishedRows ?? []}
          solvedByUser={solvedDifficulties}
        />
        <XPCurve events={recentAccepted ?? []} />
      </div>

      {/* Badges */}
      {catalog && catalog.length > 0 && (
        <section className="mb-12">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-muted-foreground text-[11px] font-medium tracking-[0.14em] uppercase">
              Badges
            </h2>
            <span className="text-muted-foreground font-mono text-[11px]">
              {unlockedCount} / {catalog.length} unlocked
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map((b) => {
              const awardedAt = awardedAtBySlug.get(b.slug);
              const unlocked = awardedAt !== undefined;
              return (
                <div
                  key={b.slug}
                  className={
                    "border-border flex items-start gap-3 rounded-[var(--radius-lg)] border p-4 transition-opacity " +
                    (unlocked
                      ? "bg-card"
                      : "bg-card/40 opacity-50 grayscale")
                  }
                >
                  <div
                    aria-hidden
                    className="text-2xl leading-none"
                    style={{ filter: unlocked ? undefined : "saturate(0)" }}
                  >
                    {b.icon}
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="font-display text-sm font-medium tracking-tight">
                      {b.name}
                    </div>
                    <div className="text-muted-foreground text-xs leading-snug">
                      {b.description}
                    </div>
                    <div className="text-muted-foreground mt-1 font-mono text-[10px] tracking-[0.06em] uppercase">
                      {unlocked
                        ? `Earned ${new Date(awardedAt!).toLocaleDateString(
                            "en-GB",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )}`
                        : "Locked"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
