"use client";

import * as React from "react";
import { HyperFormula } from "hyperformula";
import { Check, Play, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpreadsheetGrid, type CellStatus } from "./grid";
import { a1ToRC } from "@/lib/spreadsheet/coords";
import type {
  ExpectedOutput,
  SheetCell,
  SheetMatrix,
} from "@/lib/spreadsheet/types";

type Props = {
  rows: number;
  cols: number;
  initialCells: SheetCell[];
  expectedOutput: ExpectedOutput;
};

type RunResult = {
  passed: boolean;
  status: Map<string, CellStatus>;
};

export function PuzzleSolver({
  rows,
  cols,
  initialCells,
  expectedOutput,
}: Props) {
  const initialMatrix = React.useMemo(
    () => buildMatrix(rows, cols, initialCells),
    [rows, cols, initialCells],
  );

  const [values, setValues] = React.useState<SheetMatrix>(initialMatrix);
  const [, forceTick] = React.useReducer((n: number) => n + 1, 0);
  const hfRef = React.useRef<HyperFormula | null>(null);
  const [hfReady, setHfReady] = React.useState(false);
  const [runResult, setRunResult] = React.useState<RunResult | null>(null);

  // Lazy-init HyperFormula on mount. HF can't run during SSR, so we have to
  // instantiate inside an effect — the resulting setState is unavoidable.
  React.useEffect(() => {
    const hf = HyperFormula.buildFromArray(toHFData(initialMatrix), {
      licenseKey: "gpl-v3",
    });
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
        setRunResult(null);
      }
    },
    [],
  );

  const computedAt = React.useCallback(
    (row: number, col: number) => {
      const hf = hfRef.current;
      if (!hf) return undefined;
      const v = hf.getCellValue({ sheet: 0, row, col });
      if (v && typeof v === "object" && "type" in v) {
        return `#${(v as { type: string }).type}!`;
      }
      return v as string | number | boolean | null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [values],
  );

  const expectedKeys = React.useMemo(
    () => new Set(Object.keys(expectedOutput)),
    [expectedOutput],
  );

  const handleRun = () => {
    const hf = hfRef.current;
    if (!hf) return;
    const status = new Map<string, CellStatus>();
    let passed = true;
    for (const [a1, expected] of Object.entries(expectedOutput)) {
      const { row, col } = a1ToRC(a1);
      const actual = hf.getCellValue({ sheet: 0, row, col });
      const ok = compareValues(actual, expected);
      status.set(a1, ok ? "ok" : "ko");
      if (!ok) passed = false;
    }
    setRunResult({ passed, status });
  };

  const handleReset = () => {
    const old = hfRef.current;
    if (old) old.destroy();
    const hf = HyperFormula.buildFromArray(toHFData(initialMatrix), {
      licenseKey: "gpl-v3",
    });
    hfRef.current = hf;
    setValues(initialMatrix);
    setRunResult(null);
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
        statusByCell={runResult?.status}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={handleRun} disabled={!hfReady}>
          <Play size={14} aria-hidden />
          Run
        </Button>
        <Button variant="ghost" onClick={handleReset}>
          <RotateCcw size={14} aria-hidden />
          Reset
        </Button>
        <span className="text-muted-foreground ml-2 font-mono text-[11px]">
          Submissions land in PR 4 — for now Run only checks locally.
        </span>
      </div>

      {runResult && <RunBanner result={runResult} expected={expectedOutput} />}
    </div>
  );
}

function RunBanner({
  result,
  expected,
}: {
  result: RunResult;
  expected: ExpectedOutput;
}) {
  if (result.passed) {
    return (
      <div className="border-border flex items-center gap-3 rounded-[var(--radius-md)] border border-[color-mix(in_oklab,var(--accent)_50%,var(--border))] bg-[color-mix(in_oklab,var(--accent)_8%,var(--card))] px-4 py-3">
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
        <X
          size={18}
          aria-hidden
          className="text-[#DC2626]"
          strokeWidth={2.5}
        />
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

// ----------------------------------------------------------------------------
// helpers
// ----------------------------------------------------------------------------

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
    ) {
      continue;
    }
    if (cell.value === null || cell.value === undefined) continue;
    matrix[cell.row]![cell.col] = String(cell.value);
  }
  return matrix;
}

/** Convert a SheetMatrix into HyperFormula's `Sheet` (null for empty cells). */
function toHFData(matrix: SheetMatrix): (string | null)[][] {
  return matrix.map((row) => row.map((c) => (c === "" ? null : c)));
}

const NUMERIC_EPSILON = 1e-9;

function compareValues(actual: unknown, expected: unknown): boolean {
  if (actual === null || actual === undefined) {
    return expected === null || expected === undefined || expected === "";
  }
  // HF returns DetailedCellError objects for errors — never matches expected.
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
