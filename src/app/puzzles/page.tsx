import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DiffTag, type Difficulty } from "@/components/ui/diff-tag";
import { PuzzlesFiltersBar } from "@/components/puzzles/filters-bar";
import {
  applyFilters,
  parseFilters,
  type FilterablePuzzle,
} from "@/lib/puzzles/filters";

export const metadata: Metadata = { title: "Puzzles" };

type SearchParams = { [key: string]: string | string[] | undefined };

export default async function PuzzlesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);

  const supabase = await createClient();
  const user = await getCurrentUser();

  // One query for the full catalog — filtering happens in-memory because
  // we already need every row to build the tag-chip set anyway.
  const { data: puzzles } = await supabase
    .from("puzzles")
    .select(
      "id, slug, title, difficulty, xp_reward, tags, solve_count, success_rate, created_at",
    )
    .eq("is_published", true);

  const allPuzzles = (puzzles ?? []) as PuzzleRow[];

  // Solved set — only fetched when there's a user. Used for the
  // Solved / Unsolved status toggle.
  let solvedSet: Set<string> = new Set();
  if (user) {
    const { data: statuses } = await supabase
      .from("user_puzzle_status")
      .select("puzzle_id")
      .eq("user_id", user.id)
      .eq("status", "solved");
    solvedSet = new Set((statuses ?? []).map((s) => s.puzzle_id));
  }

  const filtered = applyFilters(allPuzzles, solvedSet, filters);

  // Tag chip set: every tag that appears on at least one *currently
  // visible-given-the-rest-of-the-filters* puzzle would be ideal, but
  // that would make tags pop in and out and confuse users. Use the full
  // catalog instead — chips are always stable.
  const availableTags = Array.from(
    new Set(allPuzzles.flatMap((p) => p.tags)),
  ).sort();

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

      {allPuzzles.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No puzzles published yet — check back soon.
        </p>
      ) : (
        <>
          <PuzzlesFiltersBar
            availableTags={availableTags}
            showStatus={user !== null}
            resultCount={filtered.length}
          />
          {filtered.length === 0 ? (
            <EmptyState />
          ) : (
            <PuzzleGrid puzzles={filtered} solvedSet={solvedSet} />
          )}
        </>
      )}
    </div>
  );
}

type PuzzleRow = FilterablePuzzle & {
  slug: string;
};

function EmptyState() {
  return (
    <div className="border-border bg-card rounded-[var(--radius-lg)] border p-10 text-center">
      <p className="font-display text-lg font-medium tracking-tight">
        No puzzles match these filters.
      </p>
      <p className="text-muted-foreground mt-2 text-sm">
        Try removing a difficulty or tag — or clear all filters above.
      </p>
    </div>
  );
}

function PuzzleGrid({
  puzzles,
  solvedSet,
}: {
  puzzles: PuzzleRow[];
  solvedSet: ReadonlySet<string>;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {puzzles.map((p) => {
        const solved = solvedSet.has(p.id);
        return (
          <Link key={p.id} href={`/puzzles/${p.slug}`} className="no-underline">
            <Card interactive className="flex h-full flex-col gap-4">
              <header className="flex items-center justify-between">
                <DiffTag difficulty={p.difficulty as Difficulty} />
                <div className="flex items-center gap-2">
                  {solved && (
                    <span
                      className="font-mono text-[10px] tracking-[0.12em] text-[var(--accent)] uppercase"
                      aria-label="Solved"
                    >
                      ✓ Solved
                    </span>
                  )}
                  <Badge variant="mono">+{p.xp_reward} XP</Badge>
                </div>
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
        );
      })}
    </div>
  );
}
