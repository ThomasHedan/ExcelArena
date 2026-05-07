import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, ...props }, ref) => (
    <input
      ref={ref}
      data-invalid={invalid || undefined}
      className={cn(
        "bg-input text-foreground border-border flex h-10 w-full items-center rounded-[var(--radius-md)] border px-3",
        "text-sm font-[var(--font-body)] outline-none",
        "transition-[border-color,box-shadow] duration-200 ease-[var(--ease)]",
        "placeholder:text-muted-foreground",
        "hover:[border-color:color-mix(in_oklab,var(--border),var(--foreground)_18%)]",
        "focus:border-[var(--accent)] focus-visible:[box-shadow:0_0_0_2px_var(--background),_0_0_0_4px_var(--ring)]",
        "disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed",
        "data-[invalid]:border-[#DC2626] data-[invalid]:[box-shadow:0_0_0_3px_rgba(220,38,38,0.15)]",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
