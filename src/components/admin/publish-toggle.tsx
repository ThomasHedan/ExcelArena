"use client";

import * as React from "react";
import { togglePublish } from "@/app/admin/puzzles/actions";

type Props = {
  puzzleId: string;
  initial: boolean;
};

export function PublishToggle({ puzzleId, initial }: Props) {
  const [published, setPublished] = React.useState(initial);
  const [isPending, startTransition] = React.useTransition();

  const onToggle = () => {
    const next = !published;
    setPublished(next); // optimistic
    startTransition(async () => {
      const result = await togglePublish(puzzleId, next);
      if (!result.ok) setPublished(!next); // revert
    });
  };

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={isPending}
      aria-pressed={published}
      className={
        "inline-flex h-6 w-10 items-center rounded-full border transition-colors " +
        (published
          ? "bg-[var(--accent)] border-[var(--accent)]"
          : "bg-muted border-border")
      }
    >
      <span
        className={
          "size-4 rounded-full bg-white shadow-sm transition-transform " +
          (published ? "translate-x-[18px]" : "translate-x-[2px]")
        }
      />
    </button>
  );
}
