"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import {
  ALL_DIFFICULTIES,
  DEFAULT_FILTERS,
  SORTS,
  STATUSES,
  activeFilterCount,
  parseFilters,
  serializeFilters,
  type PuzzlesFilters,
  type SortKey,
  type StatusKey,
} from "@/lib/puzzles/filters";
import type { Difficulty } from "@/components/ui/diff-tag";
import { cn } from "@/lib/utils";

type Props = {
  availableTags: string[];
  showStatus: boolean;
  resultCount: number;
};

export function PuzzlesFiltersBar({
  availableTags,
  showStatus,
  resultCount,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = React.useMemo(
    () => parseFilters(Object.fromEntries(searchParams.entries())),
    [searchParams],
  );

  // Local search state for instant typing — committed to the URL on a
  // short debounce so we don't push history entries on every keystroke.
  // When the URL `q` changes externally (e.g. via reset / back button),
  // resync. The render-time setState pattern is the React 19 way to do
  // this without an effect.
  const [searchDraft, setSearchDraft] = React.useState(filters.q);
  const [lastUrlQ, setLastUrlQ] = React.useState(filters.q);
  if (lastUrlQ !== filters.q) {
    setLastUrlQ(filters.q);
    setSearchDraft(filters.q);
  }

  const pushFilters = React.useCallback(
    (next: PuzzlesFilters) => {
      const qs = serializeFilters(next);
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  React.useEffect(() => {
    if (searchDraft === filters.q) return;
    const t = window.setTimeout(() => {
      pushFilters({ ...filters, q: searchDraft });
    }, 200);
    return () => window.clearTimeout(t);
  }, [searchDraft, filters, pushFilters]);

  const toggleDifficulty = (d: Difficulty) => {
    const set = new Set(filters.difficulties);
    if (set.has(d)) set.delete(d);
    else set.add(d);
    pushFilters({ ...filters, difficulties: Array.from(set) });
  };

  const toggleTag = (tag: string) => {
    const set = new Set(filters.tags);
    if (set.has(tag)) set.delete(tag);
    else set.add(tag);
    pushFilters({ ...filters, tags: Array.from(set) });
  };

  const setSort = (sort: SortKey) =>
    pushFilters({ ...filters, sort });

  const setStatus = (status: StatusKey) =>
    pushFilters({ ...filters, status });

  const reset = () => {
    setSearchDraft("");
    pushFilters(DEFAULT_FILTERS);
  };

  const activeCount = activeFilterCount(filters);

  return (
    <div className="border-border bg-card mb-8 flex flex-col gap-4 rounded-[var(--radius-lg)] border p-4">
      {/* Row 1: search + sort + (optional) status */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={14}
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <input
            type="search"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Search puzzles by title…"
            className="bg-input border-border h-10 w-full rounded-[var(--radius-md)] border pr-3 pl-9 text-sm outline-none focus:border-[var(--accent)]"
            aria-label="Search puzzles"
          />
        </div>

        <label className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground font-mono tracking-[0.06em] uppercase">
            Sort
          </span>
          <select
            value={filters.sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="bg-input border-border h-10 rounded-[var(--radius-md)] border px-3 text-sm outline-none focus:border-[var(--accent)]"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        {showStatus && (
          <div className="border-border inline-flex h-10 overflow-hidden rounded-[var(--radius-md)] border">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setStatus(s.value)}
                aria-pressed={filters.status === s.value}
                className={cn(
                  "px-3 text-xs font-medium transition-colors",
                  filters.status === s.value
                    ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Row 2: difficulty chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground font-mono text-[10px] tracking-[0.14em] uppercase">
          Difficulty
        </span>
        {ALL_DIFFICULTIES.map((d) => (
          <Chip
            key={d}
            active={filters.difficulties.includes(d)}
            onClick={() => toggleDifficulty(d)}
            label={d[0]!.toUpperCase() + d.slice(1)}
          />
        ))}
      </div>

      {/* Row 3: tag chips */}
      {availableTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground font-mono text-[10px] tracking-[0.14em] uppercase">
            Tags
          </span>
          {availableTags.map((tag) => (
            <Chip
              key={tag}
              active={filters.tags.includes(tag)}
              onClick={() => toggleTag(tag)}
              label={tag}
            />
          ))}
        </div>
      )}

      {/* Footer: result count + reset */}
      <div className="border-border text-muted-foreground flex items-center justify-between border-t pt-3 text-xs">
        <span className="font-mono">
          {resultCount === 0
            ? "No matches"
            : `${resultCount} puzzle${resultCount === 1 ? "" : "s"}`}
          {activeCount > 0 &&
            ` · ${activeCount} filter${activeCount === 1 ? "" : "s"} active`}
        </span>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={reset}
            className="hover:text-foreground inline-flex items-center gap-1 transition-colors"
          >
            <X size={12} aria-hidden />
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "border-border h-7 rounded-full border px-3 text-xs font-medium transition-colors",
        active
          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
          : "text-muted-foreground hover:border-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}
