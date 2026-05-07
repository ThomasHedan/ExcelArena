import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-2.5 py-0.5 text-xs leading-[18px] font-medium",
  {
    variants: {
      variant: {
        default: "bg-muted text-foreground border-border",
        accent:
          "[border-color:color-mix(in_oklab,var(--accent)_30%,transparent)] bg-[var(--accent-soft)] text-[var(--accent)]",
        outline: "text-muted-foreground border-border bg-transparent",
        mono: "bg-muted text-foreground border-transparent px-2 py-px font-mono",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
