import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DiffTag } from "@/components/ui/diff-tag";
import type { Difficulty } from "@/components/ui/diff-tag";
import { PuzzleSolver } from "@/components/spreadsheet/puzzle-solver";
import { parseDataset } from "@/lib/spreadsheet/parse-dataset";
import { getCurrentUser } from "@/lib/auth/get-current-user";

type Params = { slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("puzzles")
    .select("title")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  return { title: data?.title ?? "Puzzle" };
}

export default async function PuzzleDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: puzzle } = await supabase
    .from("puzzles")
    .select(
      `
      id, slug, title, description, difficulty, xp_reward, tags,
      solve_count, success_rate, created_at,
      puzzle_datasets (
        id, label, input_sheet_json, expected_output, is_sample, sort_order
      )
    `,
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (!puzzle) notFound();

  const me = await getCurrentUser();
  const currentUser = me
    ? { id: me.id, username: me.profile.username }
    : null;

  const sampleDataset = puzzle.puzzle_datasets
    ?.filter((d) => d.is_sample)
    .sort((a, b) => a.sort_order - b.sort_order)[0];

  const dataset = sampleDataset
    ? parseDataset(sampleDataset.input_sheet_json, sampleDataset.expected_output)
    : null;

  const formattedRate =
    Number(puzzle.success_rate) % 1 === 0
      ? String(puzzle.success_rate)
      : Number(puzzle.success_rate).toFixed(1);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-8 py-16">
      {/* Back nav */}
      <Link
        href="/puzzles"
        className="text-muted-foreground hover:text-foreground mb-10 inline-flex items-center gap-1.5 text-sm no-underline transition-colors"
      >
        <ArrowLeft size={14} aria-hidden />
        All puzzles
      </Link>

      {/* Header */}
      <header className="border-border mb-10 border-b pb-10">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <DiffTag difficulty={puzzle.difficulty as Difficulty} />
          <Badge variant="mono">+{puzzle.xp_reward} XP</Badge>
        </div>
        <h1 className="font-display m-0 text-[clamp(28px,4vw,42px)] font-semibold leading-[1.05] tracking-[-0.025em]">
          {puzzle.title}
        </h1>
        {puzzle.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {puzzle.tags.map((t) => (
              <Badge key={t}>{t}</Badge>
            ))}
          </div>
        )}
      </header>

      {/* Spreadsheet — top-of-fold for solving UX */}
      <section className="mb-12">
        <div className="text-muted-foreground mb-4 flex items-center justify-between text-[11px] font-medium tracking-[0.14em] uppercase">
          <span>Worksheet</span>
          {dataset && (
            <span className="font-mono normal-case tracking-normal">
              {Object.keys(dataset.expected).length} cell
              {Object.keys(dataset.expected).length === 1 ? "" : "s"} to fill ·{" "}
              {Object.keys(dataset.expected).join(", ")}
            </span>
          )}
        </div>
        {dataset ? (
          <PuzzleSolver
            rows={dataset.rows}
            cols={dataset.cols}
            initialCells={dataset.cells}
            expectedOutput={dataset.expected}
            puzzleId={puzzle.id}
            currentUser={currentUser}
          />
        ) : (
          <Card className="text-muted-foreground p-8 text-center text-sm">
            This puzzle has no playable dataset yet.
          </Card>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_240px]">
        {/* Left: description */}
        <section>
          <h2 className="font-display text-muted-foreground mb-4 text-[11px] font-medium tracking-[0.14em] uppercase">
            Problem statement
          </h2>
          <div className="prose-sm prose-neutral text-foreground max-w-none leading-relaxed">
            <ProblemBody markdown={puzzle.description} />
          </div>
        </section>

        {/* Right: stats */}
        <aside className="flex flex-col gap-4">
          <Card>
            <span className="text-muted-foreground font-mono text-xs tracking-[0.14em] uppercase">
              Solve count
            </span>
            <div className="font-display mt-2 text-2xl font-semibold tracking-[-0.02em]">
              {puzzle.solve_count.toLocaleString("fr-FR")}
            </div>
          </Card>
          <Card>
            <span className="text-muted-foreground font-mono text-xs tracking-[0.14em] uppercase">
              Success rate
            </span>
            <div className="font-display mt-2 text-2xl font-semibold tracking-[-0.02em]">
              {formattedRate}%
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

// Minimal markdown-to-JSX renderer for the description field.
// Only handles bold (**text**) and inline code (`code`). A real MDX
// pipeline lands when we integrate the puzzle editor in PR 3.
function ProblemBody({ markdown }: { markdown: string }) {
  const paragraphs = markdown.split(/\n\n+/);

  return (
    <>
      {paragraphs.map((para, i) => {
        const trimmed = para.trim();

        // Heading line starting with #
        if (trimmed.startsWith("#")) {
          const level = trimmed.match(/^#+/)?.[0].length ?? 1;
          const text = trimmed.replace(/^#+\s*/, "");
          const Tag = (`h${Math.min(level + 1, 6)}`) as
            | "h2"
            | "h3"
            | "h4"
            | "h5"
            | "h6";
          return (
            <Tag key={i} className="font-display mt-6 mb-2 font-medium tracking-tight">
              {text}
            </Tag>
          );
        }

        // Table (lines starting with |)
        if (trimmed.startsWith("|")) {
          return <InlineTable key={i} raw={trimmed} />;
        }

        // Regular paragraph
        return (
          <p key={i} className="mb-3 last:mb-0">
            <InlineFormat text={trimmed} />
          </p>
        );
      })}
    </>
  );
}

function InlineFormat({ text }: { text: string }) {
  // Split on **bold** and `code` patterns.
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code
              key={i}
              className="bg-muted rounded px-1 py-0.5 font-mono text-[0.85em]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function InlineTable({ raw }: { raw: string }) {
  const rows = raw
    .split("\n")
    .map((r) =>
      r
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim()),
    )
    .filter((r) => !r.every((c) => /^[-: ]+$/.test(c)));

  const [head, ...body] = rows;
  if (!head) return null;

  return (
    <div className="border-border my-4 overflow-x-auto rounded-[var(--radius-md)] border">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-border border-b">
            {head.map((cell, i) => (
              <th
                key={i}
                className="text-muted-foreground px-4 py-2 text-left font-medium"
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, ri) => (
            <tr key={ri} className="border-border border-b last:border-0">
              {row.map((cell, ci) => (
                <td key={ci} className="px-4 py-2 font-mono text-xs">
                  <InlineFormat text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
