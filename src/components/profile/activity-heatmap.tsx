import { buildHeatmap, heatmapIntensity } from "@/lib/profile/stats";
import { cn } from "@/lib/utils";

type Props = {
  timestamps: readonly string[];
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Tailwind doesn't tree-shake dynamic strings, so each intensity level
// gets a hand-listed class.
const INTENSITY_BG: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-muted",
  1: "bg-[color-mix(in_oklab,var(--accent)_25%,var(--muted))]",
  2: "bg-[color-mix(in_oklab,var(--accent)_50%,var(--muted))]",
  3: "bg-[color-mix(in_oklab,var(--accent)_75%,var(--muted))]",
  4: "bg-[var(--accent)]",
};

export function ActivityHeatmap({ timestamps }: Props) {
  const heat = buildHeatmap(timestamps);

  return (
    <section className="mb-12">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-muted-foreground text-[11px] font-medium tracking-[0.14em] uppercase">
          Activity
        </h2>
        <span className="text-muted-foreground font-mono text-[11px]">
          {heat.totalCount} submission{heat.totalCount === 1 ? "" : "s"} · last{" "}
          {heat.totalDays} days
        </span>
      </div>

      <div className="border-border bg-card overflow-x-auto rounded-[var(--radius-lg)] border p-4">
        <div className="flex gap-3">
          {/* Day-of-week labels */}
          <div className="flex flex-col gap-[3px] pt-[18px]">
            {DAY_LABELS.map((label, i) => (
              <div
                key={label}
                className="text-muted-foreground font-mono text-[9px] leading-[12px]"
                style={{ visibility: i % 2 === 1 ? "visible" : "hidden" }}
                aria-hidden
              >
                {label}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="flex flex-col gap-1">
            {/* Month labels row */}
            <div className="flex gap-[3px]">
              {heat.monthLabels.map((label, i) => (
                <div
                  key={i}
                  className="text-muted-foreground w-3 font-mono text-[9px] leading-[12px]"
                  aria-hidden
                >
                  {label}
                </div>
              ))}
            </div>
            <div className="flex gap-[3px]">
              {heat.weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-[3px]">
                  {week.map((day, di) => {
                    if (!day) {
                      return (
                        <div
                          key={di}
                          aria-hidden
                          className="h-3 w-3"
                        />
                      );
                    }
                    const level = heatmapIntensity(day.count, heat.maxCount);
                    return (
                      <div
                        key={di}
                        title={`${day.date} · ${day.count} submission${
                          day.count === 1 ? "" : "s"
                        }`}
                        className={cn(
                          "h-3 w-3 rounded-[2px]",
                          INTENSITY_BG[level],
                          day.isToday &&
                            "ring-1 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--card)]",
                        )}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="text-muted-foreground mt-4 flex items-center justify-end gap-1.5 font-mono text-[10px]">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <div
              key={lvl}
              className={cn("h-3 w-3 rounded-[2px]", INTENSITY_BG[lvl])}
              aria-hidden
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
