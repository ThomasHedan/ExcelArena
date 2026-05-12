import type { ConfigParams } from "hyperformula";

/**
 * Shared HyperFormula configuration used everywhere we instantiate HF
 * (preview, solver, server-side grader).
 *
 * `dateFormats` lets HF parse ISO 8601 dates from raw cell values — without
 * this, NETWORKDAYS / DATEDIF / etc. blow up because "2023-07-14" is treated
 * as a string. `useArrayArithmetic` enables the array-formula semantics
 * Excel 365 has by default, so idioms like SUMPRODUCT(1/COUNTIF(rng,rng))
 * for unique-counts work without explicit array entry.
 */
export const HF_CONFIG: Partial<ConfigParams> = {
  licenseKey: "gpl-v3",
  dateFormats: ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"],
  useArrayArithmetic: true,
};
