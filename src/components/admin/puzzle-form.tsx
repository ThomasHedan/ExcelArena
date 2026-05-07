"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { SpreadsheetGrid } from "@/components/spreadsheet/grid";
import {
  createPuzzle,
  updatePuzzle,
  deletePuzzle,
  type PuzzleInput,
} from "@/app/admin/puzzles/actions";
import type {
  ExpectedOutput,
  SheetCell,
  SheetMatrix,
} from "@/lib/spreadsheet/types";

type Difficulty = "easy" | "medium" | "hard" | "expert";

type ExistingPuzzle = {
  id: string;
  title: string;
  slug: string;
  description: string;
  difficulty: Difficulty;
  xp_reward: number;
  tags: string[];
  is_published: boolean;
  cells: SheetCell[];
  expected: ExpectedOutput;
};

type Props =
  | { mode: "create"; existing?: undefined }
  | { mode: "edit"; existing: ExistingPuzzle };

const DIFFICULTY_DEFAULT_XP: Record<Difficulty, number> = {
  easy: 25,
  medium: 45,
  hard: 80,
  expert: 120,
};

const GRID_ROWS = 10;
const GRID_COLS = 6;

export function PuzzleForm(props: Props) {
  const router = useRouter();
  const existing = props.mode === "edit" ? props.existing : undefined;

  // Form state. The slug and XP fields are derived from title / difficulty
  // until the admin types into them — at which point the override sticks.
  const [title, setTitle] = React.useState(existing?.title ?? "");
  const [slugOverride, setSlugOverride] = React.useState<string | null>(
    existing?.slug ?? null,
  );
  const slug = slugOverride ?? slugify(title);

  const [description, setDescription] = React.useState(
    existing?.description ?? "",
  );
  const [difficulty, setDifficulty] = React.useState<Difficulty>(
    existing?.difficulty ?? "easy",
  );
  const [xpOverride, setXpOverride] = React.useState<number | null>(
    existing?.xp_reward ?? null,
  );
  const xpReward = xpOverride ?? DIFFICULTY_DEFAULT_XP[difficulty];

  const [tagsRaw, setTagsRaw] = React.useState(
    existing?.tags.join(", ") ?? "",
  );
  const [isPublished, setIsPublished] = React.useState(
    existing?.is_published ?? false,
  );
  const [cells, setCells] = React.useState<SheetMatrix>(() =>
    cellsToMatrix(existing?.cells ?? [], GRID_ROWS, GRID_COLS),
  );
  const [expected, setExpected] = React.useState<ExpectedRow[]>(() =>
    Object.entries(existing?.expected ?? {}).map(([a1, v]) => ({
      a1,
      raw: v === null ? "" : String(v),
    })),
  );
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const [isDeleting, startDeleteTransition] = React.useTransition();

  const onCellChange = (row: number, col: number, value: string) => {
    setCells((prev) => {
      const next = prev.map((r) => r.slice());
      const targetRow = next[row];
      if (targetRow) targetRow[col] = value;
      return next;
    });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const input: PuzzleInput = {
      title: title.trim(),
      slug: slug.trim(),
      description,
      difficulty,
      xp_reward: xpReward,
      tags: tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      is_published: isPublished,
      cells: matrixToCells(cells),
      expected: rowsToExpected(expected),
    };

    startTransition(async () => {
      const action =
        props.mode === "create"
          ? createPuzzle(input)
          : updatePuzzle(props.existing.id, input);
      const result = await action;
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      if (props.mode === "create") {
        router.push("/admin/puzzles");
      } else {
        router.refresh();
      }
    });
  };

  const onDelete = () => {
    if (props.mode !== "edit") return;
    if (
      !window.confirm(
        `Delete "${props.existing.title}"? This cascades to every submission and status row for it.`,
      )
    ) {
      return;
    }
    startDeleteTransition(async () => {
      const result = await deletePuzzle(props.existing.id);
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      router.push("/admin/puzzles");
    });
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-10">
      {/* ----------------- Basics ----------------- */}
      <Section
        label="Basics"
        description="Title shown in lists and at the top of the puzzle page. The slug is the URL segment."
      >
        <Field label="Title">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Q3 working-day count"
            required
            maxLength={140}
          />
        </Field>
        <Field
          label="Slug"
          hint="Lowercase letters, digits and dashes (3–80 chars)."
        >
          <Input
            value={slug}
            onChange={(e) => setSlugOverride(e.target.value)}
            placeholder="q3-working-day-count"
            required
          />
        </Field>
        <Field
          label="Description"
          hint="Markdown supported: **bold**, `code`, # headings, | tables |."
        >
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={8}
            className="bg-input text-foreground border-border block w-full resize-y rounded-[var(--radius-md)] border px-3 py-2 font-body text-sm leading-relaxed outline-none focus:border-[var(--accent)] focus-visible:[box-shadow:0_0_0_2px_var(--background),_0_0_0_4px_var(--ring)]"
            placeholder="The user's task, in 2-5 paragraphs."
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Difficulty">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="bg-input text-foreground border-border block h-10 w-full rounded-[var(--radius-md)] border px-3 text-sm outline-none focus:border-[var(--accent)]"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="expert">Expert</option>
            </select>
          </Field>
          <Field label="XP reward" hint="Defaults to the difficulty preset.">
            <Input
              type="number"
              value={xpReward}
              min={1}
              max={10000}
              onChange={(e) =>
                setXpOverride(Number(e.target.value) || 0)
              }
              required
            />
          </Field>
          <Field label="Tags" hint="Comma-separated.">
            <Input
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="Date math, NETWORKDAYS"
            />
          </Field>
        </div>
      </Section>

      {/* ----------------- Worksheet ----------------- */}
      <Section
        label="Worksheet"
        description="Cells the user sees when they open the puzzle. Leave answer cells empty — the user fills those."
      >
        <SpreadsheetGrid
          rows={GRID_ROWS}
          cols={GRID_COLS}
          values={cells}
          onChange={onCellChange}
        />
        <p className="text-muted-foreground text-xs">
          Tip: type a value, hit <kbd className="font-mono">Enter</kbd> to commit
          and move down, or <kbd className="font-mono">Tab</kbd> to move right.
        </p>
      </Section>

      {/* ----------------- Expected output ----------------- */}
      <Section
        label="Expected output"
        description="Cells the grader checks. Numeric values are auto-detected ('63' → number 63). Use 'true' / 'false' for booleans."
      >
        <ExpectedOutputEditor rows={expected} setRows={setExpected} />
      </Section>

      {/* ----------------- Settings ----------------- */}
      <Section label="Publishing">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="mt-1 size-4 accent-[var(--accent)]"
          />
          <span>
            <span className="block font-medium text-sm">Published</span>
            <span className="text-muted-foreground block text-xs">
              When checked, the puzzle is visible at /puzzles and{" "}
              /puzzles/{slug || "<slug>"} for everyone.
            </span>
          </span>
        </label>
      </Section>

      {/* ----------------- Actions ----------------- */}
      <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        {props.mode === "edit" ? (
          <Button
            type="button"
            variant="ghost"
            onClick={onDelete}
            disabled={isPending || isDeleting}
          >
            {isDeleting ? (
              <Loader2 size={14} aria-hidden className="animate-spin" />
            ) : (
              <Trash2 size={14} aria-hidden />
            )}
            <span className="text-[#DC2626]">Delete puzzle</span>
          </Button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3">
          {serverError && (
            <span className="font-mono text-xs text-[#DC2626]">
              {serverError}
            </span>
          )}
          <Button type="submit" disabled={isPending || isDeleting}>
            {isPending ? (
              <Loader2 size={14} aria-hidden className="animate-spin" />
            ) : (
              <Save size={14} aria-hidden />
            )}
            {props.mode === "create" ? "Create puzzle" : "Save changes"}
          </Button>
        </div>
      </div>
    </form>
  );
}

// ----------------------------------------------------------------
// Sub-components
// ----------------------------------------------------------------

function Section({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8">
      <header>
        <h2 className="font-display text-muted-foreground m-0 text-[11px] font-medium tracking-[0.14em] uppercase">
          {label}
        </h2>
        {description && (
          <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
            {description}
          </p>
        )}
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-muted-foreground text-xs font-medium">{label}</span>
      {children}
      {hint && (
        <span className="text-muted-foreground text-[11px]">{hint}</span>
      )}
    </label>
  );
}

type ExpectedRow = { a1: string; raw: string };

function ExpectedOutputEditor({
  rows,
  setRows,
}: {
  rows: ExpectedRow[];
  setRows: React.Dispatch<React.SetStateAction<ExpectedRow[]>>;
}) {
  const updateRow = (i: number, patch: Partial<ExpectedRow>) => {
    setRows((prev) => prev.map((r, j) => (i === j ? { ...r, ...patch } : r)));
  };
  const removeRow = (i: number) => {
    setRows((prev) => prev.filter((_, j) => j !== i));
  };
  const addRow = () => {
    setRows((prev) => [...prev, { a1: "", raw: "" }]);
  };

  return (
    <Card className="flex flex-col gap-3 p-4">
      {rows.length === 0 && (
        <p className="text-muted-foreground text-xs">
          No expected cells yet. Add at least one — that&apos;s what the
          grader compares against.
        </p>
      )}
      {rows.map((row, i) => (
        <div
          key={i}
          className="grid gap-2 sm:grid-cols-[110px_minmax(0,1fr)_auto]"
        >
          <Input
            value={row.a1}
            onChange={(e) =>
              updateRow(i, { a1: e.target.value.toUpperCase().trim() })
            }
            placeholder="B1"
            className="font-mono"
          />
          <Input
            value={row.raw}
            onChange={(e) => updateRow(i, { raw: e.target.value })}
            placeholder="63"
          />
          <button
            type="button"
            onClick={() => removeRow(i)}
            className="text-muted-foreground hover:text-foreground inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)]"
            aria-label="Remove row"
          >
            <X size={14} aria-hidden />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addRow}
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 self-start text-xs"
      >
        <Plus size={12} aria-hidden />
        Add expected cell
      </button>
    </Card>
  );
}

// ----------------------------------------------------------------
// helpers
// ----------------------------------------------------------------

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function cellsToMatrix(
  cells: SheetCell[],
  rows: number,
  cols: number,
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

function matrixToCells(matrix: SheetMatrix): SheetCell[] {
  const out: SheetCell[] = [];
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r]!;
    for (let c = 0; c < row.length; c++) {
      const v = row[c];
      if (v && v !== "") out.push({ row: r, col: c, value: v });
    }
  }
  return out;
}

function rowsToExpected(rows: ExpectedRow[]): ExpectedOutput {
  const out: ExpectedOutput = {};
  for (const { a1, raw } of rows) {
    const key = a1.trim().toUpperCase();
    if (!key) continue;
    out[key] = parseExpectedValue(raw);
  }
  return out;
}

function parseExpectedValue(
  raw: string,
): string | number | boolean | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (/^(true|false)$/i.test(trimmed))
    return trimmed.toLowerCase() === "true";
  // Strict numeric check — avoid coercing "12abc" → 12 etc.
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isFinite(n)) return n;
  }
  return trimmed;
}
