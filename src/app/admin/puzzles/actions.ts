"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";

// ----------------------------------------------------------------
// Schema
// ----------------------------------------------------------------

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$/;
const A1_RE = /^[A-Z]+\d+$/;

const cellSchema = z.object({
  row: z.number().int().nonnegative(),
  col: z.number().int().nonnegative(),
  value: z.union([z.string(), z.number(), z.null()]),
});

const expectedValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
]);

export const puzzleInputSchema = z.object({
  title: z.string().min(1).max(140),
  slug: z.string().regex(SLUG_RE, "lowercase letters, digits, dashes"),
  description: z.string().max(20_000).default(""),
  difficulty: z.enum(["easy", "medium", "hard", "expert"]),
  xp_reward: z.number().int().min(1).max(10_000),
  tags: z.array(z.string().min(1).max(40)).max(20),
  is_published: z.boolean(),
  cells: z.array(cellSchema),
  expected: z
    .record(z.string(), expectedValueSchema)
    .refine((obj) => Object.keys(obj).every((k) => A1_RE.test(k)), {
      message: "Expected-output keys must be A1 references (e.g. B1, AA10)",
    }),
});

export type PuzzleInput = z.infer<typeof puzzleInputSchema>;

type ActionResult =
  | { ok: true; id: string; slug: string }
  | { ok: false; error: string };

// ----------------------------------------------------------------
// createPuzzle
// ----------------------------------------------------------------

export async function createPuzzle(input: PuzzleInput): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = puzzleInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const supabase = await createClient();

  const { data: puzzle, error: pErr } = await supabase
    .from("puzzles")
    .insert({
      slug: parsed.data.slug,
      title: parsed.data.title,
      description: parsed.data.description,
      difficulty: parsed.data.difficulty,
      xp_reward: parsed.data.xp_reward,
      tags: parsed.data.tags,
      is_published: parsed.data.is_published,
      author_id: admin.id,
    })
    .select("id, slug")
    .single();

  if (pErr || !puzzle) {
    return {
      ok: false,
      error: pErr?.message ?? "Failed to create puzzle",
    };
  }

  const { error: dErr } = await supabase.from("puzzle_datasets").insert({
    puzzle_id: puzzle.id,
    label: "default",
    input_sheet_json: { cells: parsed.data.cells },
    expected_output: parsed.data.expected,
    is_sample: true,
    sort_order: 0,
  });

  if (dErr) {
    // The puzzle exists but its dataset doesn't — surface the error so the
    // admin can retry. We intentionally don't roll back: subsequent edits
    // can attach a dataset to the existing puzzle row.
    return { ok: false, error: dErr.message };
  }

  revalidatePath("/admin/puzzles");
  revalidatePath("/puzzles");
  revalidatePath(`/puzzles/${puzzle.slug}`);
  return { ok: true, id: puzzle.id, slug: puzzle.slug };
}

// ----------------------------------------------------------------
// updatePuzzle
// ----------------------------------------------------------------

export async function updatePuzzle(
  puzzleId: string,
  input: PuzzleInput,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = puzzleInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const supabase = await createClient();

  const { data: puzzle, error: pErr } = await supabase
    .from("puzzles")
    .update({
      slug: parsed.data.slug,
      title: parsed.data.title,
      description: parsed.data.description,
      difficulty: parsed.data.difficulty,
      xp_reward: parsed.data.xp_reward,
      tags: parsed.data.tags,
      is_published: parsed.data.is_published,
    })
    .eq("id", puzzleId)
    .select("id, slug")
    .single();

  if (pErr || !puzzle) {
    return { ok: false, error: pErr?.message ?? "Failed to update puzzle" };
  }

  // Replace the default dataset (delete existing default, insert new).
  await supabase
    .from("puzzle_datasets")
    .delete()
    .eq("puzzle_id", puzzleId)
    .eq("label", "default");

  const { error: dErr } = await supabase.from("puzzle_datasets").insert({
    puzzle_id: puzzleId,
    label: "default",
    input_sheet_json: { cells: parsed.data.cells },
    expected_output: parsed.data.expected,
    is_sample: true,
    sort_order: 0,
  });

  if (dErr) return { ok: false, error: dErr.message };

  revalidatePath("/admin/puzzles");
  revalidatePath(`/admin/puzzles/${puzzleId}/edit`);
  revalidatePath("/puzzles");
  revalidatePath(`/puzzles/${puzzle.slug}`);
  return { ok: true, id: puzzle.id, slug: puzzle.slug };
}

// ----------------------------------------------------------------
// deletePuzzle
// ----------------------------------------------------------------

export async function deletePuzzle(
  puzzleId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase.from("puzzles").delete().eq("id", puzzleId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/puzzles");
  revalidatePath("/puzzles");
  return { ok: true };
}

// ----------------------------------------------------------------
// togglePublish — fast inline action from the list page
// ----------------------------------------------------------------

export async function togglePublish(
  puzzleId: string,
  isPublished: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase
    .from("puzzles")
    .update({ is_published: isPublished })
    .eq("id", puzzleId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/puzzles");
  revalidatePath("/puzzles");
  return { ok: true };
}

// ----------------------------------------------------------------
// helpers
// ----------------------------------------------------------------

function firstZodMessage(err: z.ZodError): string {
  const first = err.issues[0];
  if (!first) return "Validation failed";
  const path = first.path.join(".");
  return path ? `${path}: ${first.message}` : first.message;
}
