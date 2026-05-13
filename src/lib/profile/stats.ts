import type { Difficulty } from "@/components/ui/diff-tag";

// ----------------------------------------------------------------
// Activity heatmap
// ----------------------------------------------------------------

export type HeatmapDay = {
  date: string; // YYYY-MM-DD in UTC
  count: number;
  isToday: boolean;
};

export type HeatmapWeek = (HeatmapDay | null)[];

export type HeatmapData = {
  weeks: HeatmapWeek[]; // first day of column 0 sits on a Sunday
  totalDays: number;
  totalCount: number;
  maxCount: number;
  /** Pre-computed month labels per column, empty string when same month as previous column. */
  monthLabels: string[];
};

function toISODate(d: Date): string {
  // Use UTC so the grouping is timezone-stable across hosts.
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function buildHeatmap(
  timestamps: readonly string[],
  windowDays = 90,
  now: Date = new Date(),
): HeatmapData {
  // Anchor "today" to UTC midnight.
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const todayIso = toISODate(todayUtc);

  const counts = new Map<string, number>();
  for (const ts of timestamps) {
    const iso = toISODate(new Date(ts));
    counts.set(iso, (counts.get(iso) ?? 0) + 1);
  }

  const days: HeatmapDay[] = [];
  for (let i = windowDays - 1; i >= 0; i--) {
    const d = new Date(todayUtc);
    d.setUTCDate(d.getUTCDate() - i);
    const iso = toISODate(d);
    days.push({
      date: iso,
      count: counts.get(iso) ?? 0,
      isToday: iso === todayIso,
    });
  }

  // Pad the first column so it starts on Sunday (UTC).
  const firstWeekday = new Date(days[0]!.date + "T00:00:00Z").getUTCDay();
  const weeks: HeatmapWeek[] = [];
  let current: HeatmapWeek = Array<HeatmapDay | null>(firstWeekday).fill(null);
  for (const day of days) {
    current.push(day);
    if (current.length === 7) {
      weeks.push(current);
      current = [];
    }
  }
  if (current.length > 0) {
    while (current.length < 7) current.push(null);
    weeks.push(current);
  }

  // Month labels: show the month of the first defined day in each column,
  // but only when it differs from the previous column.
  let lastMonth = -1;
  const monthLabels = weeks.map((w) => {
    const firstDay = w.find((d): d is HeatmapDay => d !== null);
    if (!firstDay) return "";
    const m = new Date(firstDay.date + "T00:00:00Z").getUTCMonth();
    if (m === lastMonth) return "";
    lastMonth = m;
    return MONTH_LABELS[m]!;
  });

  let totalCount = 0;
  let maxCount = 0;
  for (const day of days) {
    totalCount += day.count;
    if (day.count > maxCount) maxCount = day.count;
  }

  return {
    weeks,
    totalDays: days.length,
    totalCount,
    maxCount,
    monthLabels,
  };
}

/** Map a per-day count onto a 0-4 intensity bucket. */
export function heatmapIntensity(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count === 0) return 0;
  if (max <= 1) return 4;
  const ratio = count / max;
  if (ratio >= 0.75) return 4;
  if (ratio >= 0.5) return 3;
  if (ratio >= 0.25) return 2;
  return 1;
}

// ----------------------------------------------------------------
// Difficulty breakdown
// ----------------------------------------------------------------

export type DifficultyStats = {
  difficulty: Difficulty;
  solved: number;
  total: number;
};

export const DIFFICULTY_ORDER: readonly Difficulty[] = [
  "easy",
  "medium",
  "hard",
  "expert",
];

export function buildDifficultyBreakdown(
  allPublished: readonly { difficulty: string }[],
  solvedByUser: readonly { difficulty: string }[],
): DifficultyStats[] {
  const totals = new Map<Difficulty, number>();
  for (const d of DIFFICULTY_ORDER) totals.set(d, 0);
  for (const p of allPublished) {
    if (isDifficulty(p.difficulty))
      totals.set(p.difficulty, (totals.get(p.difficulty) ?? 0) + 1);
  }

  const solves = new Map<Difficulty, number>();
  for (const d of DIFFICULTY_ORDER) solves.set(d, 0);
  for (const s of solvedByUser) {
    if (isDifficulty(s.difficulty))
      solves.set(s.difficulty, (solves.get(s.difficulty) ?? 0) + 1);
  }

  return DIFFICULTY_ORDER.map((d) => ({
    difficulty: d,
    solved: solves.get(d) ?? 0,
    total: totals.get(d) ?? 0,
  }));
}

function isDifficulty(s: string): s is Difficulty {
  return (DIFFICULTY_ORDER as readonly string[]).includes(s);
}

// ----------------------------------------------------------------
// XP curve (cumulative within the 90-day window)
// ----------------------------------------------------------------

export type XPPoint = { t: number; xp: number };

export function buildXPCurve(
  events: readonly { submitted_at: string; score: number | null }[],
  windowDays = 90,
  now: Date = new Date(),
): XPPoint[] {
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  start.setUTCDate(start.getUTCDate() - (windowDays - 1));
  const startMs = start.getTime();
  const endMs = now.getTime();

  const inWindow = events
    .filter((e) => {
      const t = new Date(e.submitted_at).getTime();
      return t >= startMs && t <= endMs && e.score != null && e.score > 0;
    })
    .map((e) => ({
      t: new Date(e.submitted_at).getTime(),
      score: e.score as number,
    }))
    .sort((a, b) => a.t - b.t);

  const series: XPPoint[] = [{ t: startMs, xp: 0 }];
  let cum = 0;
  for (const e of inWindow) {
    cum += e.score;
    series.push({ t: e.t, xp: cum });
  }
  series.push({ t: endMs, xp: cum });
  return series;
}

/** Build an SVG path string from an XP series, normalized to the viewBox. */
export function xpCurvePath(
  series: readonly XPPoint[],
  width: number,
  height: number,
  padY = 4,
): string {
  if (series.length < 2) return "";
  const tMin = series[0]!.t;
  const tMax = series[series.length - 1]!.t;
  const xpMax = Math.max(1, ...series.map((p) => p.xp));
  const xScale = (t: number) =>
    tMax === tMin ? 0 : ((t - tMin) / (tMax - tMin)) * width;
  const yScale = (xp: number) =>
    height - padY - (xp / xpMax) * (height - padY * 2);

  // Step function: horizontal then vertical, so the line reads as
  // "XP holds, then jumps when a submission lands".
  let path = `M ${xScale(series[0]!.t).toFixed(1)} ${yScale(series[0]!.xp).toFixed(1)}`;
  for (let i = 1; i < series.length; i++) {
    const prev = series[i - 1]!;
    const curr = series[i]!;
    path += ` L ${xScale(curr.t).toFixed(1)} ${yScale(prev.xp).toFixed(1)}`;
    path += ` L ${xScale(curr.t).toFixed(1)} ${yScale(curr.xp).toFixed(1)}`;
  }
  return path;
}
