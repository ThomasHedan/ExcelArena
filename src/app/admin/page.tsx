import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminHomePage() {
  const supabase = await createClient();

  const [
    { count: totalPuzzles },
    { count: publishedPuzzles },
    { count: totalUsers },
    { count: totalSubmissions },
  ] = await Promise.all([
    supabase.from("puzzles").select("*", { count: "exact", head: true }),
    supabase
      .from("puzzles")
      .select("*", { count: "exact", head: true })
      .eq("is_published", true),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("submissions").select("*", { count: "exact", head: true }),
  ]);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-8 py-16">
      <header className="border-border mb-10 border-b pb-8">
        <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
          Admin
        </h1>
        <p className="text-muted-foreground mt-2 max-w-[56ch] text-sm">
          Authoring tools and operational dashboards.
        </p>
      </header>

      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Puzzles" primary={totalPuzzles ?? 0} sub={`${publishedPuzzles ?? 0} published`} />
        <Stat label="Users" primary={totalUsers ?? 0} />
        <Stat label="Submissions" primary={totalSubmissions ?? 0} />
        <Stat label="Datasets" primary="—" sub="add one with each puzzle" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <AdminCard
          href="/admin/puzzles"
          title="Manage puzzles"
          body="Create, edit, publish and unpublish puzzles. Each puzzle ships with one sample dataset that drives the in-browser solver."
        />
        <AdminCard
          href="/admin/puzzles/new"
          title="New puzzle"
          body="Author a brand-new puzzle. Visual worksheet editor + expected-output checker."
        />
      </div>
    </div>
  );
}

function Stat({
  label,
  primary,
  sub,
}: {
  label: string;
  primary: number | string;
  sub?: string;
}) {
  return (
    <Card>
      <span className="text-muted-foreground font-mono text-xs tracking-[0.14em] uppercase">
        {label}
      </span>
      <div className="font-display mt-2 text-3xl font-semibold tracking-[-0.02em]">
        {typeof primary === "number"
          ? primary.toLocaleString("fr-FR")
          : primary}
      </div>
      {sub && (
        <div className="text-muted-foreground mt-1 text-xs">{sub}</div>
      )}
    </Card>
  );
}

function AdminCard({
  href,
  title,
  body,
}: {
  href: string;
  title: string;
  body: string;
}) {
  return (
    <Link href={href} className="no-underline">
      <Card interactive className="flex h-full flex-col gap-3">
        <h2 className="font-display m-0 text-lg font-medium tracking-tight">
          {title}
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed">{body}</p>
        <div className="text-muted-foreground mt-auto inline-flex items-center gap-1 text-xs">
          Open <ArrowRight size={12} aria-hidden />
        </div>
      </Card>
    </Link>
  );
}
