import Link from "next/link";
import { cn } from "@/lib/utils";

export function SiteLogo({
  className,
  href = "/",
}: {
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "font-display text-foreground inline-flex items-center text-base font-semibold tracking-[-0.02em] no-underline",
        "before:mr-2.5 before:inline-block before:h-[7px] before:w-[7px] before:rounded-[1px] before:bg-[var(--accent)] before:content-['']",
        className,
      )}
    >
      excelarena
    </Link>
  );
}
