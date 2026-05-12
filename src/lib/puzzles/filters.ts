import type { Difficulty } from "@/components/ui/diff-tag";

// ----------------------------------------------------------------
// URL schema
// ----------------------------------------------------------------
//
// /puzzles?q=<text>&d=easy,medium&tag=Pivot,XLOOKUP&sort=xp_desc&s=unsolved
//
// All params optional; comma-separated for multi-select. Comma is
// URL-safe; URLSearchParams escapes it as %2C automatically.

export const ALL_DIFFICULTIES: readonly Difficulty[] = [
  "easy",
  "medium",
  "hard",
  "expert",
] as const;

export const SORTS = [
  { value: "solves_desc", label: "Most solved" },
  { value: "xp_desc", label: "Highest XP" },
  { value: "rate_desc", label: "Highest success" },
  { value: "recent", label: "Newest first" },
] as const;

export type SortKey = (typeof SORTS)[number]["value"];

export const STATUSES = [
  { value: "all", label: "All" },
  { value: "unsolved", label: "Unsolved" },
  { value: "solved", label: "Solved" },
] as const;

export type StatusKey = (typeof STATUSES)[number]["value"];

export type PuzzlesFilters = {
  q: string;
  difficulties: Difficulty[];
  tags: string[];
  sort: SortKey;
  status: StatusKey;
};

export const DEFAULT_FILTERS: PuzzlesFilters = {
  q: "",
  difficulties: [],
  tags: [],
  sort: "solves_desc",
  status: "all",
};

// ----------------------------------------------------------------
// Parse / serialize
// ----------------------------------------------------------------

type SearchParamsLike = {
  [key: string]: string | string[] | undefined;
};

export function parseFilters(sp: SearchParamsLike): PuzzlesFilters {
  const get = (key: string): string =>
    Array.isArray(sp[key]) ? (sp[key]![0] ?? "") : (sp[key] ?? "");

  const csv = (key: string): string[] =>
    get(key)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const difficulties = csv("d").filter((d): d is Difficulty =>
    (ALL_DIFFICULTIES as readonly string[]).includes(d),
  );
  const tags = csv("tag");
  const sortRaw = get("sort");
  const sort: SortKey =
    SORTS.find((s) => s.value === sortRaw)?.value ?? DEFAULT_FILTERS.sort;
  const statusRaw = get("s");
  const status: StatusKey =
    STATUSES.find((s) => s.value === statusRaw)?.value ?? DEFAULT_FILTERS.status;

  return {
    q: get("q"),
    difficulties,
    tags,
    sort,
    status,
  };
}

/**
 * Serialize a filter set back into a query-string. Only includes params
 * that differ from defaults so URLs stay clean.
 */
export function serializeFilters(f: PuzzlesFilters): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.difficulties.length > 0) sp.set("d", f.difficulties.join(","));
  if (f.tags.length > 0) sp.set("tag", f.tags.join(","));
  if (f.sort !== DEFAULT_FILTERS.sort) sp.set("sort", f.sort);
  if (f.status !== DEFAULT_FILTERS.status) sp.set("s", f.status);
  return sp.toString();
}

export function activeFilterCount(f: PuzzlesFilters): number {
  let n = 0;
  if (f.q) n++;
  n += f.difficulties.length;
  n += f.tags.length;
  if (f.status !== DEFAULT_FILTERS.status) n++;
  return n;
}

// ----------------------------------------------------------------
// Apply
// ----------------------------------------------------------------

export type FilterablePuzzle = {
  id: string;
  title: string;
  difficulty: string;
  xp_reward: number;
  tags: string[];
  solve_count: number;
  success_rate: number;
  created_at: string;
};

export function applyFilters<P extends FilterablePuzzle>(
  puzzles: P[],
  solvedSet: ReadonlySet<string>,
  f: PuzzlesFilters,
): P[] {
  let out = puzzles;

  if (f.q) {
    const q = f.q.toLowerCase();
    out = out.filter((p) => p.title.toLowerCase().includes(q));
  }

  if (f.difficulties.length > 0) {
    const set = new Set(f.difficulties as string[]);
    out = out.filter((p) => set.has(p.difficulty));
  }

  if (f.tags.length > 0) {
    out = out.filter((p) => p.tags.some((t) => f.tags.includes(t)));
  }

  if (f.status === "solved") {
    out = out.filter((p) => solvedSet.has(p.id));
  } else if (f.status === "unsolved") {
    out = out.filter((p) => !solvedSet.has(p.id));
  }

  // Sort — clone before sorting to avoid mutating the caller's array.
  out = [...out];
  switch (f.sort) {
    case "xp_desc":
      out.sort((a, b) => b.xp_reward - a.xp_reward);
      break;
    case "rate_desc":
      out.sort((a, b) => b.success_rate - a.success_rate);
      break;
    case "recent":
      out.sort((a, b) => b.created_at.localeCompare(a.created_at));
      break;
    default:
      out.sort((a, b) => b.solve_count - a.solve_count);
  }
  return out;
}

/**
 * Difficulty rank — small integer used to surface easier puzzles first
 * inside an equal-sort bucket. Not exposed externally; kept here in case
 * we ever want secondary-sort tiebreakers.
 */
export const DIFFICULTY_RANK: Record<Difficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
  expert: 3,
};
