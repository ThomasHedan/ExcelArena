"use client";

import * as React from "react";
import { HyperFormula } from "hyperformula";
import { Check, Loader2, Play, RotateCcw, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpreadsheetGrid, type CellStatus } from "./grid";
import { a1ToRC, rcToA1 } from "@/lib/spreadsheet/coords";
import { submitSolution, type SubmitResult } from "@/lib/actions/submit";
import { HF_CONFIG } from "@/lib/spreadsheet/hf-config";
import type {
  ExpectedOutput,
  SheetCell,
  SheetMatrix,
} from "@/lib/spreadsheet/types";

type CurrentUser = { id: string; username: string };

type Props = {
  rows: number;
  cols: number;
  initialCells: SheetCell[];
  expectedOutput: ExpectedOutput;
  puzzleId: string;
  currentUser: CurrentUser | null;
};

type LocalResult = { passed: boolean; status: Map<string, CellStatus> };

export function PuzzleSolver({
  rows,
  cols,
  initialCells,
  expectedOutput,
  puzzleId,
  currentUser,
}: Props) {
  const initialMatrix = React.useMemo(
    () => buildMatrix(rows, cols, initialCells),
    [rows, cols, initialCells],
  );

  const [values, setValues] = React.useState<SheetMatrix>(initialMatrix);
  const [, forceTick] = React.useReducer((n: number) => n + 1, 0);
  const hfRef = React.useRef<HyperFormula | null>(null);
  const [hfReady, setHfReady] = React.useState(false);
  const [localResult, setLocalResult] = React.useState<LocalResult | null>(
    null,
  );
  const [serverResult, setServerResult] = React.useState<SubmitResult | null>(
    null,
  );
  const [isPending, startTransition] = React.useTransition();

  // Lazy-init HyperFormula on mount. HF can't run during SSR, so we have to
  // instantiate inside an effect — the resulting setState is unavoidable.
  React.useEffect(() => {
    const hf = HyperFormula.buildFromArray(toHFData(initialMatrix), HF_CONFIG);
    hfRef.current = hf;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHfReady(true);
    forceTick();
    return () => {
      hf.destroy();
      hfRef.current = null;
    };
  }, [initialMatrix]);

  const handleChange = React.useCallback(
    (row: number, col: number, value: string) => {
      setValues((prev) => {
        const next = prev.map((r) => r.slice());
        const targetRow = next[row];
        if (targetRow) targetRow[col] = value;
        return next;
      });
      const hf = hfRef.current;
      if (hf) {
        hf.setCellContents({ sheet: 0, row, col }, value === "" ? null : value);
        forceTick();
        setLocalResult(null);
        setServerResult(null);
      }
    },
    [],
  );

  const computedAt = React.useCallback(
    (row: number, col: number) => {
      const hf = hfRef.current;
      if (!hf) return undefined;
      // Only substitute the displayed value for formula cells. For data cells
      // — including ISO-8601 date strings HF parses into serials like 45121 —
      // we want to show the raw text the user typed, not the computed value.
      const raw = values[row]?.[col] ?? "";
      if (!raw.startsWith("=")) return undefined;
      const v = hf.getCellValue({ sheet: 0, row, col });
      if (v && typeof v === "object" && "type" in v) {
        return `#${(v as { type: string }).type}!`;
      }
      return v as string | number | boolean | null;
    },
    [values],
  );

  const expectedKeys = React.useMemo(
    () => new Set(Object.keys(expectedOutput)),
    [expectedOutput],
  );

  const cellStatusMap = React.useMemo(() => {
    // Server result is authoritative when available.
    if (serverResult?.ok) {
      return new Map(Object.entries(serverResult.cellResults)) as Map<
        string,
        CellStatus
      >;
    }
    return localResult?.status ?? null;
  }, [serverResult, localResult]);

  const handleRun = () => {
    const hf = hfRef.current;
    if (!hf) return;

    // Local eval for instant cell highlighting.
    const status = new Map<string, CellStatus>();
    let passed = true;
    for (const [a1, expected] of Object.entries(expectedOutput)) {
      const { row, col } = a1ToRC(a1);
      const actual = hf.getCellValue({ sheet: 0, row, col });
      const ok = compareValues(actual, expected);
      status.set(a1, ok ? "ok" : "ko");
      if (!ok) passed = false;
    }
    setLocalResult({ passed, status });

    // Persist to DB when authenticated.
    if (currentUser) {
      const userCells = matrixToA1Map(values);
      startTransition(async () => {
        const result = await submitSolution(puzzleId, userCells);
        setServerResult(result);
      });
    }
  };

  const handleReset = () => {
    const old = hfRef.current;
    if (old) old.destroy();
    const hf = HyperFormula.buildFromArray(toHFData(initialMatrix), HF_CONFIG);
    hfRef.current = hf;
    setValues(initialMatrix);
    setLocalResult(null);
    setServerResult(null);
    forceTick();
  };

  return (
    <div className="flex flex-col gap-4">
      <SpreadsheetGrid
        rows={rows}
        cols={cols}
        values={values}
        computedAt={computedAt}
        onChange={handleChange}
        expectedKeys={expectedKeys}
        statusByCell={cellStatusMap ?? undefined}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={handleRun} disabled={!hfReady || isPending}>
          {isPending ? (
            <Loader2 size={14} aria-hidden className="animate-spin" />
          ) : (
            <Play size={14} aria-hidden />
          )}
          Run
        </Button>
        <Button variant="ghost" onClick={handleReset} disabled={isPending}>
          <RotateCcw size={14} aria-hidden />
          Reset
        </Button>
        {!currentUser && (
          <span className="text-muted-foreground ml-2 text-xs">
            <a href="/login" className="text-foreground underline underline-offset-2">
              Sign in
            </a>{" "}
            to save your progress and earn XP.
          </span>
        )}
      </div>

      {/* Result banner — server result takes priority over local */}
      {serverResult && !serverResult.ok && (
        <ErrorBanner message={serverResult.error} />
      )}
      {serverResult?.ok && (
        <ServerResultBanner result={serverResult} expected={expectedOutput} />
      )}
      {!serverResult && localResult && (
        <LocalResultBanner result={localResult} expected={expectedOutput} />
      )}
    </div>
  );
}

// ----------------------------------------------------------------
// Banners
// ----------------------------------------------------------------

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[#DC2626]/30 bg-[#DC2626]/5 px-4 py-3 font-mono text-xs text-[#DC2626]">
      {message}
    </div>
  );
}

function ServerResultBanner({
  result,
  expected,
}: {
  result: Extract<SubmitResult, { ok: true }>;
  expected: ExpectedOutput;
}) {
  if (result.status === "accepted") {
    return (
      <div className="border border-[color-mix(in_oklab,var(--accent)_50%,var(--border))] bg-[color-mix(in_oklab,var(--accent)_8%,var(--card))] rounded-[var(--radius-md)] px-4 py-3">
        <div className="flex items-center gap-3">
          <Check
            size={18}
            aria-hidden
            className="text-[var(--accent)]"
            strokeWidth={2.5}
          />
          <div>
            <div className="font-medium">
              {result.isFirstSolve ? "First solve! 🎉" : "Correct."}
            </div>
            <div className="text-muted-foreground text-xs">
              All {Object.keys(expected).length} expected cell
              {Object.keys(expected).length === 1 ? "" : "s"} match. Saved.
            </div>
          </div>
        </div>
        {result.isFirstSolve && result.xpAwarded > 0 && (
          <div className="border-border mt-3 flex items-center gap-4 border-t pt-3">
            <div className="flex items-center gap-1.5 text-sm">
              <Trophy size={14} aria-hidden className="text-[var(--accent)]" />
              <span className="font-medium text-[var(--accent)]">
                +{result.xpAwarded} XP
              </span>
            </div>
            <div className="text-muted-foreground text-xs">
              Level {result.newLevel} · {result.newXp.toLocaleString("fr-FR")} XP total
              {result.newStreak > 1 && ` · ${result.newStreak}-day streak 🔥`}
            </div>
          </div>
        )}

        {result.newBadges.length > 0 && (
          <div className="border-border mt-3 border-t pt-3">
            <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-[0.14em] uppercase">
              {result.newBadges.length === 1
                ? "Badge unlocked"
                : `${result.newBadges.length} badges unlocked`}
            </div>
            <div className="flex flex-wrap gap-2">
              {result.newBadges.map((b) => (
                <div
                  key={b.slug}
                  className="border-border bg-[var(--background)] flex items-center gap-2 rounded-full border px-3 py-1.5"
                >
                  <span className="text-base leading-none" aria-hidden>
                    {b.icon}
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs font-medium">{b.name}</span>
                    <span className="text-muted-foreground text-[10px]">
                      {b.description}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const failed = Object.entries(result.cellResults).filter(([, s]) => s === "ko");
  return (
    <div className="rounded-[var(--radius-md)] border border-[#DC2626]/30 bg-[#DC2626]/5 px-4 py-3">
      <div className="flex items-center gap-3">
        <X size={18} aria-hidden className="text-[#DC2626]" strokeWidth={2.5} />
        <div>
          <div className="font-medium">Not quite.</div>
          <div className="text-muted-foreground text-xs">
            {failed.length} of {Object.keys(result.cellResults).length} cell
            {Object.keys(result.cellResults).length === 1 ? "" : "s"}{" "}
            don&apos;t match yet. Attempt saved.
          </div>
        </div>
      </div>
      <ul className="mt-3 space-y-1 font-mono text-[11px]">
        {failed.map(([a1]) => (
          <li key={a1} className="text-muted-foreground">
            <span className="text-foreground">{a1}</span> — expected{" "}
            <span className="text-foreground">
              {JSON.stringify(expected[a1])}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LocalResultBanner({
  result,
  expected,
}: {
  result: LocalResult;
  expected: ExpectedOutput;
}) {
  if (result.passed) {
    return (
      <div className="border border-[color-mix(in_oklab,var(--accent)_50%,var(--border))] bg-[color-mix(in_oklab,var(--accent)_8%,var(--card))] rounded-[var(--radius-md)] flex items-center gap-3 px-4 py-3">
        <Check
          size={18}
          aria-hidden
          className="text-[var(--accent)]"
          strokeWidth={2.5}
        />
        <div>
          <div className="font-medium">Correct.</div>
          <div className="text-muted-foreground text-xs">
            All {Object.keys(expected).length} expected cell
            {Object.keys(expected).length === 1 ? "" : "s"} match.
          </div>
        </div>
      </div>
    );
  }

  const failed = [...result.status.entries()].filter(([, s]) => s === "ko");
  return (
    <div className="rounded-[var(--radius-md)] border border-[#DC2626]/30 bg-[#DC2626]/5 px-4 py-3">
      <div className="flex items-center gap-3">
        <X size={18} aria-hidden className="text-[#DC2626]" strokeWidth={2.5} />
        <div>
          <div className="font-medium">Not quite.</div>
          <div className="text-muted-foreground text-xs">
            {failed.length} of {result.status.size} cell
            {result.status.size === 1 ? "" : "s"} don&apos;t match yet.
          </div>
        </div>
      </div>
      <ul className="mt-3 space-y-1 font-mono text-[11px]">
        {failed.map(([a1]) => (
          <li key={a1} className="text-muted-foreground">
            <span className="text-foreground">{a1}</span> — expected{" "}
            <span className="text-foreground">
              {JSON.stringify(expected[a1])}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------

function buildMatrix(
  rows: number,
  cols: number,
  cells: SheetCell[],
): SheetMatrix {
  const matrix: SheetMatrix = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ""),
  );
  for (const cell of cells) {
    if (
      cell.row < 0 ||
      cell.row >= rows ||
      cell.col < 0 ||
      cell.col >= cols
    )
      continue;
    if (cell.value === null || cell.value === undefined) continue;
    matrix[cell.row]![cell.col] = String(cell.value);
  }
  return matrix;
}

function toHFData(matrix: SheetMatrix): (string | null)[][] {
  return matrix.map((row) => row.map((c) => (c === "" ? null : c)));
}

/** Serialize the full grid as A1→value, skipping empty cells. */
function matrixToA1Map(matrix: SheetMatrix): Record<string, string> {
  const out: Record<string, string> = {};
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r]!;
    for (let c = 0; c < row.length; c++) {
      const v = row[c];
      if (v) out[rcToA1(r, c)] = v;
    }
  }
  return out;
}

const NUMERIC_EPSILON = 1e-9;

function compareValues(actual: unknown, expected: unknown): boolean {
  if (actual === null || actual === undefined) {
    return expected === null || expected === undefined || expected === "";
  }
  if (typeof actual === "object" && actual !== null && "type" in actual) {
    return false;
  }
  if (typeof expected === "number" && typeof actual === "number") {
    return Math.abs(expected - actual) < NUMERIC_EPSILON;
  }
  if (typeof expected === "boolean" || typeof actual === "boolean") {
    return Boolean(expected) === Boolean(actual);
  }
  return String(actual).trim() === String(expected).trim();
}
