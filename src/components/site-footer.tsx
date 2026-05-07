import Link from "next/link";
import { SiteLogo } from "./site-logo";

const COLUMNS = [
  {
    heading: "Product",
    links: [
      { href: "/puzzles", label: "Puzzles" },
      { href: "/leaderboard", label: "Leaderboard" },
      { href: "/masterclass", label: "Masterclass" },
    ],
  },
  {
    heading: "Learn",
    links: [
      { href: "/docs", label: "Documentation" },
      { href: "/docs/lookup", label: "Lookup functions" },
      { href: "/docs/dates", label: "Dates" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { href: "#", label: "Terms" },
      { href: "#", label: "Privacy" },
      { href: "#", label: "Contact" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-border mt-auto border-t">
      <div className="mx-auto max-w-[1200px] px-8 pt-16 pb-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <SiteLogo />
            <p className="text-muted-foreground mt-4 max-w-[280px] text-sm leading-relaxed">
              The competitive practice platform for finance, controlling and
              analytics professionals.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <h4 className="text-muted-foreground mb-4 text-[11px] font-medium tracking-[0.12em] uppercase">
                {col.heading}
              </h4>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-foreground text-sm no-underline transition-colors hover:text-[var(--accent)]"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-border text-muted-foreground mt-14 flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-xs">
          <span>© {new Date().getFullYear()} ExcelArena.</span>
          <span className="font-mono">excelarena/web</span>
        </div>
      </div>
    </footer>
  );
}
