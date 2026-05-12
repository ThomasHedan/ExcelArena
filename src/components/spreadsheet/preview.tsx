"use client";

import * as React from "react";
import { HyperFormula } from "hyperformula";
import { SpreadsheetGrid } from "./grid";
import type { SheetMatrix } from "@/lib/spreadsheet/types";
import { HF_CONFIG } from "@/lib/spreadsheet/hf-config";

// A static, read-only NETWORKDAYS demo for the homepage hero.
// Mirrors the seeded "Q3 working-day count" puzzle so visitors can see
// a real formula evaluating before they sign up.
const PREVIEW: SheetMatrix = [
  ["Holiday dates", '=NETWORKDAYS("2023-07-01","2023-09-30",A2:A3)'],
  ["2023-07-14", ""],
  ["2023-08-15", ""],
  ["", ""],
];

const ROWS = PREVIEW.length;
const COLS = PREVIEW[0]!.length;

export function SpreadsheetPreview() {
  const hfRef = React.useRef<HyperFormula | null>(null);
  const [, force] = React.useReducer((n: number) => n + 1, 0);

  React.useEffect(() => {
    const hf = HyperFormula.buildFromArray(
      PREVIEW.map((row) => row.map((c) => (c === "" ? null : c))),
      HF_CONFIG,
    );
    hfRef.current = hf;
    force();
    return () => {
      hf.destroy();
      hfRef.current = null;
    };
  }, []);

  // Only override the displayed value for formula cells. For data cells
  // (e.g. "2023-07-14"), HF coerces the string to a date serial — but we
  // want the human-readable text the user typed, not 45121.
  const computedAt = React.useCallback((row: number, col: number) => {
    const hf = hfRef.current;
    if (!hf) return undefined;
    const raw = PREVIEW[row]?.[col] ?? "";
    if (!raw.startsWith("=")) return undefined;
    const v = hf.getCellValue({ sheet: 0, row, col });
    if (v && typeof v === "object" && "type" in v) {
      return `#${(v as { type: string }).type}!`;
    }
    return v as string | number | boolean | null;
  }, []);

  return (
    <div className="bg-card border-border flex flex-col gap-3 rounded-[var(--radius-lg)] border p-4">
      <div className="text-muted-foreground flex items-center justify-between font-mono text-[10px] tracking-[0.14em] uppercase">
        <span>Live preview</span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
          HyperFormula
        </span>
      </div>
      <SpreadsheetGrid
        rows={ROWS}
        cols={COLS}
        values={PREVIEW}
        computedAt={computedAt}
        readOnly
        compact
      />
      <p className="text-muted-foreground text-[11px] leading-relaxed">
        B1 evaluates <code className="font-mono">=NETWORKDAYS</code> over Q3
        2023, excluding two French public holidays.
      </p>
    </div>
  );
}
