import { cn } from "@/lib/utils";

export type Difficulty = "easy" | "medium" | "hard" | "expert";

const LABELS: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
};

export function DiffTag({
  difficulty,
  className,
}: {
  difficulty: Difficulty;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "text-muted-foreground inline-flex items-center gap-1.5 text-xs font-medium",
        className,
      )}
    >
      <span className={cn("diff-dot", difficulty)} aria-hidden />
      {LABELS[difficulty]}
    </span>
  );
}
