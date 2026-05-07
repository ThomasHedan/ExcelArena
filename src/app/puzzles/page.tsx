import type { Metadata } from "next";

export const metadata: Metadata = { title: "Puzzles" };

export default function PuzzlesPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-8 py-20">
      <header className="border-border mb-10 border-b pb-8">
        <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
          Puzzles
        </h1>
        <p className="text-muted-foreground mt-2 max-w-[60ch] text-sm">
          Hand-written puzzles, sourced from real workflows. Listing, filters
          and the in-browser spreadsheet land in PR 2 → PR 4.
        </p>
      </header>
      <p className="text-muted-foreground text-sm">
        Coming up in PR 2: full puzzle catalog wired to Supabase, with seeded
        sample puzzles.
      </p>
    </div>
  );
}
