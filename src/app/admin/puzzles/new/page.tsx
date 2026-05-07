import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PuzzleForm } from "@/components/admin/puzzle-form";

export const metadata: Metadata = { title: "Admin · New puzzle" };

export default function NewPuzzlePage() {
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
        <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
          New puzzle
        </h1>
        <p className="text-muted-foreground mt-2 max-w-[56ch] text-sm">
          Author the metadata, the worksheet a user will see when they start,
          and the cells the grader checks.
        </p>
      </header>

      <PuzzleForm mode="create" />
    </div>
  );
}
