import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { DiffTag } from "@/components/ui/diff-tag";
import type { Difficulty } from "@/components/ui/diff-tag";
import { PublishToggle } from "@/components/admin/publish-toggle";

export const metadata: Metadata = { title: "Admin · Puzzles" };

export default async function AdminPuzzlesPage() {
  const supabase = await createClient();

  const { data: puzzles } = await supabase
    .from("puzzles")
    .select(
      "id, slug, title, difficulty, xp_reward, is_published, solve_count, success_rate, created_at",
    )
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto w-full max-w-[1100px] px-8 py-16">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
            Puzzles
          </h1>
          <p className="text-muted-foreground mt-2 max-w-[56ch] text-sm">
            All puzzles in the database — drafts and published. Toggle the
            switch on the right to publish or unpublish.
          </p>
        </div>
        <Link href="/admin/puzzles/new" className="no-underline">
          <Button size="md">
            <Plus size={14} aria-hidden />
            New puzzle
          </Button>
        </Link>
      </header>

      {!puzzles || puzzles.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No puzzles yet. Create the first one to get rolling.
        </p>
      ) : (
        <div className="border-border overflow-hidden rounded-[var(--radius-lg)] border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-border border-b">
                <th className="text-muted-foreground px-4 py-3 text-left font-medium text-xs">
                  Title
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left font-medium text-xs">
                  Difficulty
                </th>
                <th className="text-muted-foreground px-4 py-3 text-right font-medium text-xs">
                  XP
                </th>
                <th className="text-muted-foreground px-4 py-3 text-right font-medium text-xs">
                  Solves
                </th>
                <th className="text-muted-foreground px-4 py-3 text-right font-medium text-xs">
                  Rate
                </th>
                <th className="text-muted-foreground px-4 py-3 text-center font-medium text-xs">
                  Published
                </th>
                <th className="text-muted-foreground w-10 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {puzzles.map((p) => (
                <tr key={p.id} className="border-border border-b last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <Link
                        href={`/puzzles/${p.slug}`}
                        className="hover:text-foreground text-foreground font-medium no-underline hover:underline"
                      >
                        {p.title}
                      </Link>
                      <span className="text-muted-foreground font-mono text-[11px]">
                        /{p.slug}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <DiffTag difficulty={p.difficulty as Difficulty} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    +{p.xp_reward}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {p.solve_count.toLocaleString("fr-FR")}
                  </td>
                  <td className="text-muted-foreground px-4 py-3 text-right font-mono text-xs tabular-nums">
                    {p.success_rate}%
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center">
                      <PublishToggle
                        puzzleId={p.id}
                        initial={p.is_published}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/puzzles/${p.id}/edit`}
                      className="text-muted-foreground hover:text-foreground inline-flex"
                      aria-label={`Edit ${p.title}`}
                    >
                      <Pencil size={14} aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
