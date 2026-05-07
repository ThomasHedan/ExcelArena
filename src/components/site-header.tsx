"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SiteLogo } from "./site-logo";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

type SessionUser = {
  username: string;
  avatar_url: string | null;
  isAdmin: boolean;
};

const NAV = [
  { href: "/puzzles", label: "Puzzles" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/docs", label: "Documentation" },
  { href: "/masterclass", label: "Masterclass" },
];

export function SiteHeader({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 backdrop-blur",
        "[background:color-mix(in_oklab,var(--background),transparent_12%)]",
        "border-b transition-[border-color] duration-200 ease-[var(--ease)]",
        scrolled ? "border-border" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-8">
        <SiteLogo />
        <nav className="hidden gap-7 md:flex">
          {NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-[13px] font-medium no-underline transition-colors duration-200",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user?.isAdmin && (
            <Link href="/admin" className="inline-flex" aria-label="Admin">
              <Button variant="ghost" size="sm">
                Admin
              </Button>
            </Link>
          )}
          <ThemeToggle />
          {user ? (
            <Link
              href={`/profile/${user.username}`}
              className="inline-flex"
              aria-label="Open profile"
            >
              <Button variant="secondary" size="sm">
                {user.username}
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/login" className="inline-flex">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/login" className="inline-flex">
                <Button variant="primary" size="sm">
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
