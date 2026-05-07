import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap select-none",
    "font-medium tracking-[-0.005em]",
    "rounded-[var(--radius-md)] border border-transparent",
    "transition-[background,border-color,color,box-shadow,transform] duration-200 ease-[var(--ease)]",
    "disabled:cursor-not-allowed disabled:opacity-45",
    "focus-visible:[box-shadow:0_0_0_2px_var(--background),_0_0_0_4px_var(--ring)] focus-visible:outline-none",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)] hover:not-disabled:[filter:brightness(0.95)] active:not-disabled:translate-y-[0.5px] active:not-disabled:[filter:brightness(0.9)]",
        secondary:
          "bg-card text-foreground border-border hover:not-disabled:bg-muted",
        ghost: "text-foreground hover:not-disabled:bg-muted bg-transparent",
        danger:
          "border-border bg-transparent text-[#DC2626] hover:not-disabled:border-[rgba(220,38,38,0.4)] hover:not-disabled:bg-[rgba(220,38,38,0.08)]",
      },
      size: {
        sm: "h-8 rounded-[var(--radius-sm)] px-[14px] text-[13px]",
        md: "h-10 px-5 text-sm",
        lg: "h-12 px-6 text-[15px]",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export { buttonVariants };
