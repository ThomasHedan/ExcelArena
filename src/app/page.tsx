import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DiffTag } from "@/components/ui/diff-tag";
import { SpreadsheetPreview } from "@/components/spreadsheet/preview";

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-8">
      {/* Hero — the spreadsheet visual is wired in PR 3 (Univer integration). */}
      <section className="py-24">
        <div className="grid items-center gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <span className="border-border bg-card text-muted-foreground mb-7 inline-flex items-center gap-2.5 rounded-full border px-3 py-1.5 text-xs">
              <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-foreground)]">
                New
              </span>
              Weekly arena · finishes Sunday 23:59 CET
            </span>
            <h1 className="font-display m-0 text-[clamp(48px,6vw,80px)] leading-[0.98] font-semibold tracking-[-0.035em] text-balance">
              Master Excel
              <br />
              by{" "}
              <span className="font-medium tracking-[-0.04em] text-[var(--accent)] italic">
                competing
              </span>
              .
            </h1>
            <p className="text-muted-foreground mt-6 mb-9 max-w-[520px] text-lg leading-relaxed">
              Scoped puzzles drawn from real finance, controlling and analytics
              workflows. Solve, rank, and level up the muscle memory that
              separates fluent operators from formula-googlers.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/login">
                <Button size="lg">
                  Start free
                  <ArrowRight size={14} aria-hidden />
                </Button>
              </Link>
              <Link href="/puzzles/q3-working-day-count">
                <Button size="lg" variant="secondary">
                  View a sample puzzle
                </Button>
              </Link>
            </div>
          </div>

          <SpreadsheetPreview />
        </div>
      </section>

      {/* Featured puzzles (static cards for PR 1) */}
      <section className="pb-24">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="text-muted-foreground mb-3 inline-block text-[11px] font-medium tracking-[0.14em] uppercase">
              <span className="mr-2 font-mono text-[var(--accent)]">02</span>
              Featured this week
            </span>
            <h2 className="font-display m-0 max-w-[720px] text-[clamp(32px,4vw,44px)] leading-[1.05] font-semibold tracking-[-0.025em]">
              Three puzzles, three textures —<br /> pick where to start.
            </h2>
          </div>
          <Link
            href="/puzzles"
            className="text-muted-foreground hover:text-foreground text-sm no-underline transition-colors"
          >
            See all puzzles →
          </Link>
        </header>

        <div className="grid gap-4 md:grid-cols-3">
          {FEATURED.map((p) => (
            <Link
              key={p.slug}
              href={`/puzzles/${p.slug}`}
              className="no-underline"
            >
              <Card interactive className="flex h-full flex-col gap-4">
                <header className="flex items-center justify-between">
                  <DiffTag difficulty={p.difficulty} />
                  <Badge variant="mono">+{p.xp} XP</Badge>
                </header>
                <h3 className="font-display m-0 min-h-[44px] text-lg font-medium tracking-[-0.01em]">
                  {p.title}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </div>
                <div className="border-border text-muted-foreground mt-auto flex items-center gap-4 border-t pt-4 text-xs">
                  <span className="font-mono">{p.solves} solves</span>
                  <span className="font-mono">{p.rate}% rate</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

// Hardcoded so the home renders identically even when the DB is offline.
// Slugs must match `supabase/seed.sql`.
const FEATURED = [
  {
    slug: "q3-working-day-count",
    title: "Q3 working-day count",
    difficulty: "easy" as const,
    xp: 25,
    tags: ["Date math", "NETWORKDAYS"],
    solves: "3 902",
    rate: 81,
  },
  {
    slug: "monthly-pivot-of-sales",
    title: "Monthly pivot of sales",
    difficulty: "medium" as const,
    xp: 45,
    tags: ["Pivot", "SUMIF"],
    solves: "1 248",
    rate: 64,
  },
  {
    slug: "bidirectional-client-lookup",
    title: "Bidirectional client lookup",
    difficulty: "expert" as const,
    xp: 120,
    tags: ["Lookup", "XLOOKUP"],
    solves: "412",
    rate: 28,
  },
];
