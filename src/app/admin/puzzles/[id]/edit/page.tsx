import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PuzzleForm } from "@/components/admin/puzzle-form";
import type {
  ExpectedOutput,
  SheetCell,
} from "@/lib/spreadsheet/types";

type Params = { id: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("puzzles")
    .select("title")
    .eq("id", id)
    .maybeSingle();
  return { title: `Admin · Edit ${data?.title ?? "puzzle"}` };
}

export default async function EditPuzzlePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: puzzle } = await supabase
    .from("puzzles")
    .select(
      `id, slug, title, description, difficulty, xp_reward, tags, is_published,
       puzzle_datasets ( label, input_sheet_json, expected_output, is_sample, sort_order )`,
    )
    .eq("id", id)
    .maybeSingle();

  if (!puzzle) notFound();

  // Pick the default dataset (or any sample, falling back to the first).
  const dataset =
    puzzle.puzzle_datasets?.find((d) => d.label === "default") ??
    puzzle.puzzle_datasets?.find((d) => d.is_sample) ??
    puzzle.puzzle_datasets?.[0];

  return (
    <div className="mx-auto w-full max-w-[1100px] px-8 py-16">
      <Link
        href="/admin/puzzles"
        className="text-muted-foreground hover:text-foreground mb-10 inline-flex items-center gap-1.5 text-sm no-underline transition-colors"
      >
        <ArrowLeft size={14} aria-hidden />
        Back to puzzles
      </Link>

      <header className="border-border mb-10 border-b pb-8">
        <span className="text-muted-foreground mb-3 inline-block text-[11px] font-medium tracking-[0.14em] uppercase">
          Edit
        </span>
        <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
          {puzzle.title}
        </h1>
        <p className="text-muted-foreground mt-2 font-mono text-xs">
          /{puzzle.slug}
        </p>
      </header>

      <PuzzleForm
        mode="edit"
        existing={{
          id: puzzle.id,
          title: puzzle.title,
          slug: puzzle.slug,
          description: puzzle.description,
          difficulty: puzzle.difficulty as
            | "easy"
            | "medium"
            | "hard"
            | "expert",
          xp_reward: puzzle.xp_reward,
          tags: puzzle.tags,
          is_published: puzzle.is_published,
          cells: extractCells(dataset?.input_sheet_json),
          expected: extractExpected(dataset?.expected_output),
        }}
      />
    </div>
  );
}

function extractCells(raw: unknown): SheetCell[] {
  if (!raw || typeof raw !== "object") return [];
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj["cells"])) return [];
  return (obj["cells"] as unknown[]).flatMap((c) => {
    if (!c || typeof c !== "object") return [];
    const cell = c as Record<string, unknown>;
    const row = Number(cell["row"]);
    const col = Number(cell["col"]);
    if (!Number.isInteger(row) || !Number.isInteger(col)) return [];
    const value = cell["value"];
    if (
      value === null ||
      value === undefined ||
      typeof value === "string" ||
      typeof value === "number"
    ) {
      return [{ row, col, value: value ?? null }];
    }
    return [];
  });
}

function extractExpected(raw: unknown): ExpectedOutput {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: ExpectedOutput = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (
      v === null ||
      typeof v === "string" ||
      typeof v === "number" ||
      typeof v === "boolean"
    ) {
      out[k] = v;
    }
  }
  return out;
}
