/**
 * Spreadsheet coordinate helpers.
 *
 * The puzzle datasets store cells in two notations:
 *   - input_sheet_json.cells : array of {row, col, value} (0-indexed)
 *   - expected_output        : map keyed by A1 strings ("B1", "AA12", ...)
 *
 * These helpers convert between them and validate addresses.
 */

const A_CHAR = "A".charCodeAt(0);

/** "A" -> 0, "B" -> 1, "Z" -> 25, "AA" -> 26, "AB" -> 27, ... */
export function colLetterToIndex(letters: string): number {
  let result = 0;
  for (const ch of letters.toUpperCase()) {
    const code = ch.charCodeAt(0) - A_CHAR;
    if (code < 0 || code > 25) {
      throw new Error(`Invalid column letter: ${letters}`);
    }
    result = result * 26 + (code + 1);
  }
  return result - 1;
}

/** 0 -> "A", 25 -> "Z", 26 -> "AA", ... */
export function colIndexToLetter(index: number): string {
  if (index < 0) throw new Error(`Invalid column index: ${index}`);
  let n = index;
  let out = "";
  while (true) {
    out = String.fromCharCode(A_CHAR + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
    if (n < 0) break;
  }
  return out;
}

/** "B1" -> {row:0, col:1}. Throws on malformed input. */
export function a1ToRC(address: string): { row: number; col: number } {
  const match = /^([A-Za-z]+)(\d+)$/.exec(address.trim());
  if (!match) throw new Error(`Invalid A1 address: ${address}`);
  const [, letters, digits] = match;
  return {
    row: parseInt(digits!, 10) - 1,
    col: colLetterToIndex(letters!),
  };
}

/** {row:0, col:1} -> "B1" */
export function rcToA1(row: number, col: number): string {
  return `${colIndexToLetter(col)}${row + 1}`;
}
