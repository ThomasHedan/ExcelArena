import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="flex flex-1 flex-col">
      {/* Subtle "admin mode" chrome so it's obvious this section is privileged. */}
      <div className="border-border bg-[color-mix(in_oklab,var(--accent)_5%,var(--card))] border-b">
        <div className="text-muted-foreground mx-auto flex h-9 max-w-[1200px] items-center justify-between px-8 text-[11px] tracking-[0.14em] uppercase">
          <span className="flex items-center gap-2 font-mono">
            <span className="size-1.5 rounded-full bg-[var(--accent)]" />
            Admin
          </span>
          <nav className="flex items-center gap-5 font-mono">
            <Link
              href="/admin"
              className="hover:text-foreground transition-colors"
            >
              Home
            </Link>
            <Link
              href="/admin/puzzles"
              className="hover:text-foreground transition-colors"
            >
              Puzzles
            </Link>
            <Link
              href="/"
              className="hover:text-foreground transition-colors"
            >
              ↩ Exit
            </Link>
          </nav>
        </div>
      </div>
      {children}
    </div>
  );
}
