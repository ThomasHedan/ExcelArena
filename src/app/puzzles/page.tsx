import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DiffTag } from "@/components/ui/diff-tag";
import type { Difficulty } from "@/components/ui/diff-tag";
import type { Puzzle } from "@/lib/supabase/database.types";

export const metadata: Metadata = { title: "Puzzles" };

export default async function PuzzlesPage() {
  const supabase = await createClient();

  const { data: puzzles } = await supabase
    .from("puzzles")
    .select(
      "id, slug, title, difficulty, xp_reward, tags, solve_count, success_rate",
    )
    .eq("is_published", true)
    .order("solve_count", { ascending: false });

  return (
    <div className="mx-auto w-full max-w-[1200px] px-8 py-20">
      <header className="border-border mb-10 border-b pb-8">
        <span className="text-muted-foreground mb-3 inline-block text-[11px] font-medium tracking-[0.14em] uppercase">
          <span className="mr-2 font-mono text-[var(--accent)]">01</span>
          Catalog
        </span>
        <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
          Puzzles
        </h1>
        <p className="text-muted-foreground mt-2 max-w-[56ch] text-sm">
          Hand-written puzzles drawn from real finance, controlling and
          analytics workflows. Pick one and solve it in the browser.
        </p>
      </header>

      {!puzzles || puzzles.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No puzzles published yet — check back soon.
        </p>
      ) : (
        <PuzzleGrid puzzles={puzzles} />
      )}
    </div>
  );
}

type PuzzleRow = Pick<
  Puzzle,
  "id" | "slug" | "title" | "difficulty" | "xp_reward" | "tags" | "solve_count" | "success_rate"
>;

function PuzzleGrid({ puzzles }: { puzzles: PuzzleRow[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {puzzles.map((p) => (
        <Link key={p.id} href={`/puzzles/${p.slug}`} className="no-underline">
          <Card interactive className="flex h-full flex-col gap-4">
            <header className="flex items-center justify-between">
              <DiffTag difficulty={p.difficulty as Difficulty} />
              <Badge variant="mono">+{p.xp_reward} XP</Badge>
            </header>
            <h2 className="font-display m-0 min-h-[44px] text-lg font-medium tracking-[-0.01em]">
              {p.title}
            </h2>
            {p.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
            )}
            <div className="border-border text-muted-foreground mt-auto flex items-center gap-4 border-t pt-4 text-xs">
              <span className="font-mono">
                {p.solve_count.toLocaleString("fr-FR")} solves
              </span>
              <span className="font-mono">{p.success_rate}% rate</span>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  );
}
