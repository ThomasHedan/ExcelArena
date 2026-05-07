"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { colIndexToLetter, rcToA1 } from "@/lib/spreadsheet/coords";

export type CellStatus = "ok" | "ko";

type Props = {
  rows: number;
  cols: number;
  /** Raw user-entered text per cell, indexed [row][col]. Empty cells use "". */
  values: string[][];
  /**
   * Resolves the *computed* value of a cell (after formula evaluation).
   * If returns undefined, the raw value is shown as-is.
   */
  computedAt?: (
    row: number,
    col: number,
  ) => string | number | boolean | null | undefined;
  /** Callback when the user commits a change (Enter / blur). */
  onChange?: (row: number, col: number, value: string) => void;
  /** Cells (in A1 form) that are part of the expected output — gets a subtle accent rail. */
  expectedKeys?: ReadonlySet<string>;
  /** Last-run pass/fail per A1 cell. Drives green / red cell tinting. */
  statusByCell?: ReadonlyMap<string, CellStatus>;
  readOnly?: boolean;
  /** Compact: smaller cells & headers, used for the homepage preview. */
  compact?: boolean;
  className?: string;
};

export function SpreadsheetGrid({
  rows,
  cols,
  values,
  computedAt,
  onChange,
  expectedKeys,
  statusByCell,
  readOnly,
  compact,
  className,
}: Props) {
  const [selected, setSelected] = React.useState<{
    row: number;
    col: number;
  } | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  const cellHeight = compact ? "h-7" : "h-8";
  const headerSize = compact ? "text-[10px]" : "text-[11px]";
  const cellText = compact ? "text-[11px]" : "text-xs";
  const colWidth = compact ? "min-w-[88px]" : "min-w-[110px]";

  const startEdit = (row: number, col: number, initial?: string) => {
    if (readOnly) return;
    setSelected({ row, col });
    setEditing(true);
    setDraft(initial ?? values[row]?.[col] ?? "");
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const commit = () => {
    if (!selected || !editing) return;
    onChange?.(selected.row, selected.col, draft);
    setEditing(false);
  };

  const cancel = () => {
    setEditing(false);
    setDraft("");
  };

  const formulaBarText = (() => {
    if (!selected) return "";
    if (editing) return draft;
    return values[selected.row]?.[selected.col] ?? "";
  })();

  return (
    <div className={cn("flex flex-col", className)}>
      {/* Formula bar */}
      {!compact && (
        <div className="border-border bg-card flex items-center gap-2 rounded-t-[var(--radius-md)] border border-b-0 px-3 py-2">
          <span className="text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
            fx
          </span>
          <span className="text-muted-foreground font-mono text-[11px]">
            {selected ? rcToA1(selected.row, selected.col) : "—"}
          </span>
          <input
            value={formulaBarText}
            onChange={(e) => {
              if (!selected) return;
              setEditing(true);
              setDraft(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") cancel();
            }}
            onBlur={() => editing && commit()}
            disabled={!selected || readOnly}
            className="bg-background text-foreground border-border flex-1 rounded border px-2 py-1 font-mono text-xs outline-none focus:border-[var(--accent)]"
            placeholder={selected ? "Enter a value or =FORMULA" : "Select a cell"}
          />
        </div>
      )}

      {/* Grid */}
      <div
        className={cn(
          "border-border bg-card overflow-x-auto border",
          compact
            ? "rounded-[var(--radius-md)]"
            : "rounded-b-[var(--radius-md)]",
        )}
      >
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th
                className={cn(
                  "bg-muted text-muted-foreground border-border sticky left-0 border-r border-b w-10 font-mono font-normal",
                  cellHeight,
                  headerSize,
                )}
                aria-hidden
              />
              {Array.from({ length: cols }, (_, c) => (
                <th
                  key={c}
                  className={cn(
                    "bg-muted text-muted-foreground border-border border-r border-b font-mono font-normal",
                    cellHeight,
                    headerSize,
                    colWidth,
                  )}
                >
                  {colIndexToLetter(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, r) => (
              <tr key={r}>
                <td
                  className={cn(
                    "bg-muted text-muted-foreground border-border sticky left-0 border-r border-b text-center font-mono font-normal",
                    cellHeight,
                    headerSize,
                  )}
                >
                  {r + 1}
                </td>
                {Array.from({ length: cols }, (_, c) => {
                  const a1 = rcToA1(r, c);
                  const isSelected =
                    selected?.row === r && selected?.col === c;
                  const isEditing = isSelected && editing;
                  const raw = values[r]?.[c] ?? "";
                  const computed = computedAt?.(r, c);
                  const display = isEditing
                    ? draft
                    : computed !== undefined && computed !== null
                      ? String(computed)
                      : raw;
                  const isFormula =
                    !isEditing && raw.startsWith("=") && computed !== undefined;
                  const isExpected = expectedKeys?.has(a1) ?? false;
                  const status = statusByCell?.get(a1);

                  return (
                    <td
                      key={c}
                      onClick={() => {
                        if (!isSelected) {
                          setSelected({ row: r, col: c });
                          setEditing(false);
                        }
                      }}
                      onDoubleClick={() => startEdit(r, c)}
                      onKeyDown={(e) => {
                        if (readOnly) return;
                        if (e.key === "Enter" || e.key === "F2") {
                          e.preventDefault();
                          startEdit(r, c);
                        } else if (
                          e.key.length === 1 &&
                          !e.ctrlKey &&
                          !e.metaKey
                        ) {
                          e.preventDefault();
                          startEdit(r, c, e.key);
                        } else if (e.key === "Backspace" || e.key === "Delete") {
                          e.preventDefault();
                          onChange?.(r, c, "");
                        }
                      }}
                      tabIndex={isSelected ? 0 : -1}
                      className={cn(
                        "border-border relative border-r border-b align-middle",
                        cellHeight,
                        cellText,
                        // base
                        "outline-none",
                        isExpected && "bg-[color-mix(in_oklab,var(--accent)_6%,transparent)]",
                        status === "ok" &&
                          "bg-[color-mix(in_oklab,var(--accent)_18%,transparent)]",
                        status === "ko" &&
                          "bg-[color-mix(in_oklab,#DC2626_15%,transparent)]",
                        isSelected &&
                          "ring-2 ring-[var(--accent)] ring-inset z-10",
                      )}
                    >
                      {isEditing ? (
                        <input
                          ref={inputRef}
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              commit();
                              if (r + 1 < rows)
                                setSelected({ row: r + 1, col: c });
                            } else if (e.key === "Tab") {
                              e.preventDefault();
                              commit();
                              if (c + 1 < cols)
                                setSelected({ row: r, col: c + 1 });
                            } else if (e.key === "Escape") {
                              cancel();
                            }
                          }}
                          onBlur={commit}
                          className="absolute inset-0 w-full bg-[var(--background)] px-2 font-mono outline-none"
                        />
                      ) : (
                        <div
                          className={cn(
                            "h-full w-full overflow-hidden px-2 leading-[var(--cell-height,32px)] whitespace-nowrap",
                            isFormula && "font-mono",
                            typeof computed === "number" && "text-right tabular-nums",
                          )}
                          title={raw.startsWith("=") ? raw : undefined}
                        >
                          {display}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
