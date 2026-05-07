# ExcelArena

The competitive practice platform for finance, controlling and analytics
professionals. Solve hand-written Excel puzzles drawn from real workflows,
climb a global leaderboard, and progress through documentation tied to the
puzzles you struggle on.

> **Status: PR 1 — scaffolding.** Auth + global layout + design system are in
> place. Puzzles, scoring engine and gamification land in subsequent PRs (see
> the spec for the full roadmap).

---

## Stack

| Layer            | Choice                                                |
| ---------------- | ----------------------------------------------------- |
| Framework        | Next.js 16 (App Router) + React 19 + TypeScript strict |
| Styling          | Tailwind CSS 4 (CSS variables → `@theme inline`)      |
| UI primitives    | Hand-rolled, mirroring the design system in `tokens.css` |
| Auth + DB        | Supabase (Postgres, RLS, magic-link)                  |
| Forms            | Server Actions + Zod                                  |
| Spreadsheet      | _PR 3:_ Univer (`@univerjs/presets`)                  |
| Scoring engine   | _PR 4:_ HyperFormula (server-side)                    |
| Hosting          | Vercel                                                |

> The original spec mentions Next.js 15. We installed Next.js 16, which is the
> current latest. The App Router API surface is essentially identical; the one
> rename to be aware of is `middleware.ts` → `proxy.ts` (we use `proxy.ts`).

---

## Local development

### Prerequisites

- Node.js ≥ 20.9
- pnpm 10
- Docker (for Supabase local stack)

### One-time setup

```bash
pnpm install
cp .env.example .env.local

# Boot the local Supabase stack (Postgres, Auth, Storage, Studio).
# Docker must be running.
pnpm db:start
```

`pnpm db:start` prints the anon key and service role key. Paste them into
`.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=...        # from the CLI output
SUPABASE_SERVICE_ROLE_KEY=...            # server-only
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Run the app

```bash
pnpm dev          # http://localhost:3000
pnpm typecheck    # tsc --noEmit
pnpm lint         # eslint
pnpm build        # production build
```

### Database workflow

```bash
pnpm db:start     # supabase start
pnpm db:reset     # rerun all migrations + seed.sql
pnpm db:diff      # generate a migration from your schema changes
pnpm db:types     # regenerate src/lib/supabase/database.types.ts
pnpm db:stop      # stop the stack
```

Migrations live in `supabase/migrations/`. Add new files with the timestamp
prefix used by `supabase migration new <name>` and never edit a migration
that has already shipped.

### Magic-link sign-in locally

When the local stack is running, magic-link emails are captured by the
**Inbucket** mock SMTP at <http://127.0.0.1:54324>. Click the link in the
captured email to complete sign-in.

---

## Project layout

```
src/
├── app/
│   ├── (auth)
│   │   ├── login/                 # magic-link entry
│   │   └── auth/callback/         # link landing endpoint
│   ├── onboarding/                # username pick after first sign-in
│   ├── profile/[username]/        # public profile
│   ├── puzzles/                   # PR 2: catalog
│   ├── leaderboard/               # PR 5: rankings
│   ├── layout.tsx
│   ├── page.tsx                   # landing
│   └── globals.css                # design tokens + Tailwind 4 @theme
├── components/                    # SiteHeader, SiteFooter, ThemeToggle, …
│   └── ui/                        # Button, Input, Card, Badge, DiffTag
├── lib/
│   ├── auth/get-current-user.ts   # cached server-side session loader
│   ├── env.ts                     # zod-validated env vars
│   ├── supabase/                  # ssr/browser/server clients + types
│   └── utils.ts                   # cn() helper
└── proxy.ts                       # Next 16 proxy: session refresh + guards
supabase/
├── config.toml
├── migrations/
│   └── 20260507000000_init_profiles.sql
└── seed.sql
```

---

## Design system

The visual language is defined in `src/app/globals.css` as CSS variables
(matching the `tokens.css` reference shipped with the spec) and exposed to
Tailwind 4 utilities through `@theme inline`. Themes are switched by
toggling `data-theme="dark"` on `<html>` (no class names, no flash — see
`ThemeScript`).

| Token            | Tailwind utility                  |
| ---------------- | --------------------------------- |
| `--background`   | `bg-background`                   |
| `--foreground`   | `text-foreground`                 |
| `--card`         | `bg-card` / `text-card-foreground`|
| `--muted`        | `bg-muted` / `text-muted-foreground` |
| `--border`       | `border-border`                   |
| `--accent`       | `bg-accent` / `text-accent`       |
| `--ring`         | `ring-ring` (used directly via shadow) |
| Radii            | `rounded-[var(--radius-md)]` etc. |

---

## Roadmap (high-level)

- **PR 1 (this PR)** — scaffold, auth, layout, profile.
- **PR 2** — puzzle DB schema (full), seeded sample puzzles, list + detail
  views (no spreadsheet yet).
- **PR 3** — Univer integration; spreadsheet editor.
- **PR 4** — HyperFormula scoring engine (3-pass: structural, primary
  dataset, hidden datasets), `/submit` route.
- **PR 5** — XP/level/streak, leaderboard, badges.
- **PR 6** — MDX documentation.
- **PR 7** — Masterclass landing + lead capture.
- **PR 8** — Admin CRUD with visual check editor.
- **PR 9** — Polish, dark mode, responsive.
- **V2** — community puzzle creation + peer review (see `section 13` of the
  spec).

---

## License

ExcelArena is released under the terms in [LICENSE](./LICENSE).
