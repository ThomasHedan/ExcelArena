import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function LeaderboardPage() {
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, xp, level, current_streak")
    .order("xp", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto w-full max-w-[900px] px-8 py-20">
      <header className="border-border mb-10 border-b pb-8">
        <span className="text-muted-foreground mb-3 inline-block text-[11px] font-medium tracking-[0.14em] uppercase">
          <span className="mr-2 font-mono text-[var(--accent)]">03</span>
          Rankings
        </span>
        <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
          Leaderboard
        </h1>
        <p className="text-muted-foreground mt-2 max-w-[56ch] text-sm">
          Global standings by total XP. Solve more puzzles to climb the ranks.
        </p>
      </header>

      {!profiles || profiles.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No solvers yet — be the first!
        </p>
      ) : (
        <LeaderboardTable profiles={profiles} />
      )}
    </div>
  );
}

type ProfileRow = {
  id: string;
  username: string;
  xp: number;
  level: number;
  current_streak: number;
};

function LeaderboardTable({ profiles }: { profiles: ProfileRow[] }) {
  return (
    <div className="border-border overflow-hidden rounded-[var(--radius-lg)] border">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-border border-b">
            <th className="text-muted-foreground w-12 px-4 py-3 text-left font-medium text-xs">
              #
            </th>
            <th className="text-muted-foreground px-4 py-3 text-left font-medium text-xs">
              Player
            </th>
            <th className="text-muted-foreground px-4 py-3 text-left font-medium text-xs">
              Level
            </th>
            <th className="text-muted-foreground px-4 py-3 text-right font-medium text-xs">
              XP
            </th>
            <th className="text-muted-foreground px-4 py-3 text-right font-medium text-xs">
              Streak
            </th>
          </tr>
        </thead>
        <tbody>
          {profiles.map((p, i) => {
            const rank = i + 1;
            return (
              <tr key={p.id} className="border-border border-b last:border-0">
                <td className="text-muted-foreground px-4 py-3 font-mono text-xs tabular-nums">
                  {rank <= 3 ? (
                    <span className={MEDAL_CLASS[rank - 1]}>{rank}</span>
                  ) : (
                    rank
                  )}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/profile/${p.username}`}
                    className="hover:text-foreground text-foreground font-medium no-underline hover:underline"
                  >
                    @{p.username}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="accent" className="text-xs">
                    Lv {p.level}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                  {p.xp.toLocaleString("fr-FR")}
                </td>
                <td className="text-muted-foreground px-4 py-3 text-right font-mono text-xs tabular-nums">
                  {p.current_streak > 0 ? (
                    <span>
                      {p.current_streak}
                      {p.current_streak >= 7 ? " 🔥" : ""}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const MEDAL_CLASS = [
  "text-[#F59E0B] font-semibold", // gold
  "text-[#9CA3AF] font-semibold", // silver
  "text-[#B45309] font-semibold", // bronze
];
