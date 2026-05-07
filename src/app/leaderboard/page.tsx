import type { Metadata } from "next";

export const metadata: Metadata = { title: "Leaderboard" };

export default function LeaderboardPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-8 py-20">
      <header className="border-border mb-10 border-b pb-8">
        <h1 className="font-display m-0 text-4xl font-semibold tracking-[-0.025em]">
          Leaderboard
        </h1>
        <p className="text-muted-foreground mt-2 max-w-[60ch] text-sm">
          Global, weekly and per-puzzle rankings. Wired in PR 5 once the
          submissions table starts collecting data.
        </p>
      </header>
    </div>
  );
}
