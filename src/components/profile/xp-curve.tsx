import { buildXPCurve, xpCurvePath } from "@/lib/profile/stats";

type Props = {
  events: readonly { submitted_at: string; score: number | null }[];
};

const WIDTH = 600;
const HEIGHT = 80;

export function XPCurve({ events }: Props) {
  const series = buildXPCurve(events);
  const earned = series[series.length - 1]?.xp ?? 0;
  const path = xpCurvePath(series, WIDTH, HEIGHT);
  // Fill area underneath the line for visual weight.
  const areaPath = path
    ? `${path} L ${WIDTH} ${HEIGHT} L 0 ${HEIGHT} Z`
    : "";

  return (
    <section className="mb-12">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-muted-foreground text-[11px] font-medium tracking-[0.14em] uppercase">
          XP curve · last 90 days
        </h2>
        <span className="font-mono text-[11px] text-[var(--accent)]">
          +{earned.toLocaleString("fr-FR")} XP
        </span>
      </div>
      <div className="border-border bg-card rounded-[var(--radius-lg)] border p-4">
        {earned === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-xs">
            No XP earned in the last 90 days yet.
          </p>
        ) : (
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="block h-20 w-full"
            role="img"
            aria-label={`XP curve, ${earned} XP earned in the last 90 days`}
          >
            <defs>
              <linearGradient id="xpFill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--accent)"
                  stopOpacity="0.25"
                />
                <stop
                  offset="100%"
                  stopColor="var(--accent)"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#xpFill)" />
            <path
              d={path}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.5"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        )}
      </div>
    </section>
  );
}
