"use server";

import { revalidatePath } from "next/cache";
import { HyperFormula } from "hyperformula";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { a1ToRC } from "@/lib/spreadsheet/coords";
import { HF_CONFIG } from "@/lib/spreadsheet/hf-config";
import type { SheetCell, ExpectedOutput } from "@/lib/spreadsheet/types";

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------

export type CellResult = "ok" | "ko";

export type AwardedBadge = {
  slug: string;
  name: string;
  description: string;
  icon: string;
};

export type SubmitResult =
  | {
      ok: true;
      status: "accepted" | "wrong_answer";
      cellResults: Record<string, CellResult>;
      xpAwarded: number;
      newXp: number;
      newLevel: number;
      newStreak: number;
      isFirstSolve: boolean;
      newBadges: AwardedBadge[];
    }
  | { ok: false; error: string };

// ----------------------------------------------------------------
// Public action
// ----------------------------------------------------------------

/**
 * Grades a puzzle attempt server-side, persists the result to `submissions`
 * and updates `user_puzzle_status` + `profiles` XP / streak.
 *
 * `userCells` is an A1-keyed map of every non-empty cell the user entered
 * (including formula strings starting with "=").
 */
export async function submitSolution(
  puzzleId: string,
  userCells: Record<string, string>,
): Promise<SubmitResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not authenticated" };

  const supabase = await createClient();

  // Fetch puzzle + datasets in one shot.
  const { data: puzzle, error: puzzleErr } = await supabase
    .from("puzzles")
    .select(
      `id, slug, xp_reward, difficulty,
       puzzle_datasets ( id, input_sheet_json, expected_output, is_sample, sort_order )`,
    )
    .eq("id", puzzleId)
    .eq("is_published", true)
    .maybeSingle();

  if (puzzleErr || !puzzle) return { ok: false, error: "Puzzle not found" };

  // Prefer the first sample dataset; fall back to any dataset.
  const dataset = (puzzle.puzzle_datasets ?? [])
    .sort((a, b) => a.sort_order - b.sort_order)
    .find((d) => d.is_sample) ?? puzzle.puzzle_datasets?.[0];

  if (!dataset) return { ok: false, error: "No dataset for this puzzle" };

  // ----------------------------------------------------------------
  // Grade server-side with HyperFormula
  // ----------------------------------------------------------------

  const baseCells = parseCells(dataset.input_sheet_json);
  const expectedOutput = parseExpected(dataset.expected_output);

  if (!baseCells || !expectedOutput) {
    return { ok: false, error: "Malformed puzzle dataset" };
  }

  let grade: { status: "accepted" | "wrong_answer"; cellResults: Record<string, CellResult> };
  try {
    grade = gradeSheet(baseCells, userCells, expectedOutput);
  } catch {
    return { ok: false, error: "Grading failed" };
  }

  const score = grade.status === "accepted" ? puzzle.xp_reward : 0;

  // Count prior attempts BEFORE inserting — drives the perfect-first-try badge.
  const { count: priorAttempts } = await supabase
    .from("submissions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("puzzle_id", puzzleId);

  // ----------------------------------------------------------------
  // Persist submission
  // ----------------------------------------------------------------

  await supabase.from("submissions").insert({
    puzzle_id: puzzleId,
    user_id: user.id,
    status: grade.status,
    answer_json: userCells,
    score,
    evaluated_at: new Date().toISOString(),
  });

  // ----------------------------------------------------------------
  // Update user_puzzle_status
  // ----------------------------------------------------------------

  const { data: existing } = await supabase
    .from("user_puzzle_status")
    .select("status, best_score")
    .eq("user_id", user.id)
    .eq("puzzle_id", puzzleId)
    .maybeSingle();

  const isFirstSolve =
    grade.status === "accepted" && existing?.status !== "solved";

  const newStatus =
    grade.status === "accepted"
      ? "solved"
      : existing?.status === "solved"
        ? "solved"
        : "attempted";

  const bestScore = Math.max(score, existing?.best_score ?? 0);

  await supabase.from("user_puzzle_status").upsert({
    user_id: user.id,
    puzzle_id: puzzleId,
    status: newStatus,
    best_score: bestScore,
    first_solved_at:
      isFirstSolve ? new Date().toISOString() : undefined,
  });

  // ----------------------------------------------------------------
  // Award XP + update streak (only on first solve)
  // ----------------------------------------------------------------

  let xpAwarded = 0;
  let newXp = user.profile.xp;
  let newLevel = user.profile.level;
  let newStreak = user.profile.current_streak;

  if (isFirstSolve) {
    xpAwarded = puzzle.xp_reward;
    newXp = user.profile.xp + xpAwarded;
    newLevel = computeLevel(newXp);
    newStreak = computeStreak(
      user.profile.last_solved_at,
      user.profile.current_streak,
    );

    await supabase
      .from("profiles")
      .update({
        xp: newXp,
        level: newLevel,
        current_streak: newStreak,
        last_solved_at: new Date().toISOString(),
      })
      .eq("id", user.id);
  }

  // ----------------------------------------------------------------
  // Award badges (only on first solve — all current triggers depend on
  // XP / streak / level which only change at that moment).
  // ----------------------------------------------------------------

  let newBadges: AwardedBadge[] = [];
  if (isFirstSolve) {
    newBadges = await awardBadges(supabase, user.id, {
      isPerfectFirstTry: (priorAttempts ?? 0) === 0,
      newLevel,
      newStreak,
    });
  }

  revalidatePath(`/profile/${user.profile.username}`);

  return {
    ok: true,
    status: grade.status,
    cellResults: grade.cellResults,
    xpAwarded,
    newXp,
    newLevel,
    newStreak,
    isFirstSolve,
    newBadges,
  };
}

// ----------------------------------------------------------------
// Badge attribution
// ----------------------------------------------------------------

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

type BadgeContext = {
  isPerfectFirstTry: boolean;
  newLevel: number;
  newStreak: number;
};

async function awardBadges(
  supabase: SupabaseClient,
  userId: string,
  ctx: BadgeContext,
): Promise<AwardedBadge[]> {
  // Existing badge slugs for this user.
  const { data: existing } = await supabase
    .from("user_badges")
    .select("badges ( slug )")
    .eq("user_id", userId);

  const existingSlugs = new Set<string>(
    (existing ?? []).flatMap((row) => {
      const b = row.badges;
      const slug = Array.isArray(b) ? b[0]?.slug : (b as { slug?: string } | null)?.slug;
      return slug ? [slug] : [];
    }),
  );

  const candidates: { slug: string; qualifies: boolean }[] = [
    { slug: "first-solve", qualifies: true },
    { slug: "perfect-first-try", qualifies: ctx.isPerfectFirstTry },
    { slug: "streak-3", qualifies: ctx.newStreak >= 3 },
    { slug: "streak-7", qualifies: ctx.newStreak >= 7 },
    { slug: "level-5", qualifies: ctx.newLevel >= 5 },
    { slug: "level-10", qualifies: ctx.newLevel >= 10 },
  ];

  const targetSlugs = candidates
    .filter((c) => c.qualifies && !existingSlugs.has(c.slug))
    .map((c) => c.slug);

  if (targetSlugs.length === 0) return [];

  const { data: badges } = await supabase
    .from("badges")
    .select("id, slug, name, description, icon")
    .in("slug", targetSlugs);

  if (!badges || badges.length === 0) return [];

  await supabase
    .from("user_badges")
    .insert(badges.map((b) => ({ user_id: userId, badge_id: b.id })));

  return badges.map((b) => ({
    slug: b.slug,
    name: b.name,
    description: b.description,
    icon: b.icon,
  }));
}

// ----------------------------------------------------------------
// Grading
// ----------------------------------------------------------------

const EPSILON = 1e-9;

function gradeSheet(
  baseCells: SheetCell[],
  userCells: Record<string, string>,
  expectedOutput: ExpectedOutput,
): { status: "accepted" | "wrong_answer"; cellResults: Record<string, CellResult> } {
  // Determine grid dimensions from base + user cells + expected keys.
  let maxRow = 0;
  let maxCol = 0;
  for (const cell of baseCells) {
    if (cell.row > maxRow) maxRow = cell.row;
    if (cell.col > maxCol) maxCol = cell.col;
  }
  for (const a1 of [...Object.keys(userCells), ...Object.keys(expectedOutput)]) {
    try {
      const { row, col } = a1ToRC(a1);
      if (row > maxRow) maxRow = row;
      if (col > maxCol) maxCol = col;
    } catch {
      // ignore malformed keys
    }
  }

  const rows = maxRow + 2;
  const cols = maxCol + 2;

  // Build 2D data array.
  const data: (string | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null),
  );

  for (const cell of baseCells) {
    const row = data[cell.row];
    if (row && cell.row < rows && cell.col < cols) {
      row[cell.col] = cell.value !== null ? String(cell.value) : null;
    }
  }

  // Apply user overrides.
  for (const [a1, value] of Object.entries(userCells)) {
    try {
      const { row, col } = a1ToRC(a1);
      const dataRow = data[row];
      if (dataRow && row < rows && col < cols) {
        dataRow[col] = value === "" ? null : value;
      }
    } catch {
      // ignore
    }
  }

  const hf = HyperFormula.buildFromArray(data, HF_CONFIG);

  try {
    const cellResults: Record<string, CellResult> = {};
    let allOk = true;

    for (const [a1, expected] of Object.entries(expectedOutput)) {
      const { row, col } = a1ToRC(a1);
      const actual = hf.getCellValue({ sheet: 0, row, col });
      const ok = valuesMatch(actual, expected);
      cellResults[a1] = ok ? "ok" : "ko";
      if (!ok) allOk = false;
    }

    return {
      status: allOk ? "accepted" : "wrong_answer",
      cellResults,
    };
  } finally {
    hf.destroy();
  }
}

function valuesMatch(actual: unknown, expected: unknown): boolean {
  if (actual === null || actual === undefined) {
    return expected === null || expected === undefined || expected === "";
  }
  if (typeof actual === "object" && actual !== null && "type" in actual) {
    return false; // HyperFormula error cell
  }
  if (typeof expected === "number" && typeof actual === "number") {
    return Math.abs(expected - actual) < EPSILON;
  }
  if (typeof expected === "boolean" || typeof actual === "boolean") {
    return Boolean(expected) === Boolean(actual);
  }
  return String(actual).trim() === String(expected).trim();
}

// ----------------------------------------------------------------
// XP / level / streak helpers
// ----------------------------------------------------------------

/**
 * level = floor(sqrt(xp / 25)) + 1
 * Milestones: 0→1, 25→2, 100→3, 225→4, 400→5, 625→6 ...
 */
function computeLevel(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 25)) + 1);
}

function computeStreak(
  lastSolvedAt: string | null,
  currentStreak: number,
): number {
  if (!lastSolvedAt) return 1;
  const now = Date.now();
  const last = new Date(lastSolvedAt).getTime();
  const todayDay = Math.floor(now / 86_400_000);
  const lastDay = Math.floor(last / 86_400_000);
  const diff = todayDay - lastDay;
  if (diff === 0) return currentStreak; // already solved today
  if (diff === 1) return currentStreak + 1; // consecutive day
  return 1; // streak broken
}

// ----------------------------------------------------------------
// Parsing helpers
// ----------------------------------------------------------------

function parseCells(raw: unknown): SheetCell[] | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj["cells"])) return null;
  return (obj["cells"] as unknown[]).flatMap((c) => {
    if (!c || typeof c !== "object") return [];
    const cell = c as Record<string, unknown>;
    const row = Number(cell["row"]);
    const col = Number(cell["col"]);
    if (!Number.isInteger(row) || !Number.isInteger(col)) return [];
    const value = cell["value"];
    return [{
      row,
      col,
      value: value === null || value === undefined ? null : (typeof value === "string" || typeof value === "number" ? value : String(value)),
    }];
  });
}

function parseExpected(raw: unknown): ExpectedOutput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const result: ExpectedOutput = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[A-Z]+\d+$/.test(key)) continue;
    if (
      val === null ||
      typeof val === "string" ||
      typeof val === "number" ||
      typeof val === "boolean"
    ) {
      result[key] = val;
    }
  }
  return result;
}
