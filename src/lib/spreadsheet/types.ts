/**
 * Shapes shared between the puzzle dataset JSON, the React grid, and the
 * HyperFormula bridge.
 */

export type SheetCell = {
  row: number;
  col: number;
  /** Raw value as stored in puzzle_datasets.input_sheet_json — string or null. */
  value: string | number | null;
};

export type InputSheet = {
  cells: SheetCell[];
};

/** A1-keyed expected output, e.g. {"B1": 63}. */
export type ExpectedOutput = Record<string, string | number | boolean | null>;

/** A 2D matrix indexed [row][col] of raw user-entered strings. */
export type SheetMatrix = string[][];
