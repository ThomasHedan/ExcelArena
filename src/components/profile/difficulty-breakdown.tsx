import { DiffTag } from "@/components/ui/diff-tag";
import {
  buildDifficultyBreakdown,
  type DifficultyStats,
} from "@/lib/profile/stats";

type Props = {
  allPublished: readonly { difficulty: string }[];
  solvedByUser: readonly { difficulty: string }[];
};

export function DifficultyBreakdown({ allPublished, solvedByUser }: Props) {
  const stats = buildDifficultyBreakdown(allPublished, solvedByUser);
  const totalSolved = stats.reduce((acc, s) => acc + s.solved, 0);
  const totalPuzzles = stats.reduce((acc, s) => acc + s.total, 0);

  return (
    <section className="mb-12">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-muted-foreground text-[11px] font-medium tracking-[0.14em] uppercase">
          By difficulty
        </h2>
        <span className="text-muted-foreground font-mono text-[11px]">
          {totalSolved} / {totalPuzzles} puzzles solved
        </span>
      </div>
      <div className="border-border bg-card flex flex-col gap-3 rounded-[var(--radius-lg)] border p-4">
        {stats.map((row) => (
          <DifficultyRow key={row.difficulty} row={row} />
        ))}
      </div>
    </section>
  );
}

function DifficultyRow({ row }: { row: DifficultyStats }) {
  const pct = row.total === 0 ? 0 : Math.round((row.solved / row.total) * 100);
  return (
    <div className="grid grid-cols-[80px_1fr_auto] items-center gap-4">
      <DiffTag difficulty={row.difficulty} />
      <div className="bg-muted relative h-2 overflow-hidden rounded-full">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[var(--accent)] transition-[width]"
          style={{ width: `${pct}%` }}
          aria-hidden
        />
      </div>
      <span className="text-muted-foreground w-24 text-right font-mono text-xs tabular-nums">
        {row.solved} / {row.total}
        <span className="ml-2 text-foreground/60">({pct}%)</span>
      </span>
    </div>
  );
}
