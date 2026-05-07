import { z } from "zod";
import type {
  ExpectedOutput,
  InputSheet,
  SheetCell,
} from "./types";

const cellValueSchema = z.union([z.string(), z.number(), z.null()]);

const sheetCellSchema: z.ZodType<SheetCell> = z.object({
  row: z.number().int().nonnegative(),
  col: z.number().int().nonnegative(),
  value: cellValueSchema,
});

const inputSheetSchema: z.ZodType<InputSheet> = z.object({
  cells: z.array(sheetCellSchema),
});

const expectedOutputSchema: z.ZodType<ExpectedOutput> = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.boolean(), z.null()]),
);

const A1_KEY = /^[A-Z]+\d+$/;

export type ParsedDataset = {
  cells: SheetCell[];
  expected: ExpectedOutput;
  rows: number;
  cols: number;
};

const MIN_ROWS = 8;
const MIN_COLS = 4;

/**
 * Validates the JSONB blobs from `puzzle_datasets` and computes a minimum
 * grid size that fits both the input sheet and every expected-output cell.
 *
 * Returns null if either blob is malformed — caller should treat that as
 * "puzzle has no playable dataset" and degrade gracefully.
 */
export function parseDataset(
  inputSheetJson: unknown,
  expectedOutput: unknown,
): ParsedDataset | null {
  const sheetParsed = inputSheetSchema.safeParse(inputSheetJson);
  const expectedParsed = expectedOutputSchema.safeParse(expectedOutput);
  if (!sheetParsed.success || !expectedParsed.success) return null;

  const expected: ExpectedOutput = {};
  let maxRow = 0;
  let maxCol = 0;

  for (const cell of sheetParsed.data.cells) {
    if (cell.row > maxRow) maxRow = cell.row;
    if (cell.col > maxCol) maxCol = cell.col;
  }

  for (const [a1, value] of Object.entries(expectedParsed.data)) {
    if (!A1_KEY.test(a1)) continue;
    expected[a1] = value;
    const { row, col } = a1KeyToRC(a1);
    if (row > maxRow) maxRow = row;
    if (col > maxCol) maxCol = col;
  }

  return {
    cells: sheetParsed.data.cells,
    expected,
    rows: Math.max(MIN_ROWS, maxRow + 2),
    cols: Math.max(MIN_COLS, maxCol + 2),
  };
}

function a1KeyToRC(a1: string): { row: number; col: number } {
  const match = /^([A-Z]+)(\d+)$/.exec(a1);
  if (!match) return { row: 0, col: 0 };
  const [, letters, digits] = match;
  let col = 0;
  for (const ch of letters!) col = col * 26 + (ch.charCodeAt(0) - 64);
  return { row: parseInt(digits!, 10) - 1, col: col - 1 };
}
