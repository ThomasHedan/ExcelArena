-- ============================================================
-- ExcelArena — PR 2 migration
-- New tables: puzzles, puzzle_datasets, submissions,
--             user_puzzle_status, badges, user_badges,
--             masterclass_leads
-- ============================================================

-- ------------------------------------------------------------
-- puzzles
-- ------------------------------------------------------------

create table public.puzzles (
  id           uuid        primary key default gen_random_uuid(),
  slug         citext      unique not null,
  title        text        not null,
  description  text        not null default '',
  difficulty   text        not null
                           check (difficulty in ('easy', 'medium', 'hard', 'expert')),
  xp_reward    integer     not null default 25
                           check (xp_reward > 0),
  tags         text[]      not null default '{}',
  is_published boolean     not null default false,
  author_id    uuid        references public.profiles (id) on delete set null,
  solve_count  integer     not null default 0 check (solve_count >= 0),
  success_rate numeric(5,2) not null default 0
                           check (success_rate between 0 and 100),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint puzzles_slug_format
    check (slug ~ '^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$')
);

comment on table public.puzzles is
  'Hand-crafted Excel puzzles. Only rows with is_published=true are visible to the public.';

create index puzzles_difficulty_idx   on public.puzzles (difficulty);
create index puzzles_published_idx    on public.puzzles (is_published) where is_published;
create index puzzles_solve_count_idx  on public.puzzles (solve_count desc);

create trigger puzzles_set_updated_at
  before update on public.puzzles
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- puzzle_datasets
-- A puzzle can have multiple datasets (visible sample + hidden
-- test sets). In PR 3+ these feed directly into HyperFormula.
-- ------------------------------------------------------------

create table public.puzzle_datasets (
  id                uuid    primary key default gen_random_uuid(),
  puzzle_id         uuid    not null references public.puzzles (id) on delete cascade,
  label             text    not null default 'default',
  input_sheet_json  jsonb   not null default '{}',
  expected_output   jsonb   not null default '{}',
  is_sample         boolean not null default false,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now()
);

comment on table public.puzzle_datasets is
  'Input/output data for a puzzle. is_sample=true rows are shown to users; hidden rows drive automated grading.';

create index puzzle_datasets_puzzle_idx on public.puzzle_datasets (puzzle_id);

-- ------------------------------------------------------------
-- submissions
-- ------------------------------------------------------------

create table public.submissions (
  id           uuid        primary key default gen_random_uuid(),
  puzzle_id    uuid        not null references public.puzzles (id) on delete cascade,
  user_id      uuid        not null references public.profiles (id) on delete cascade,
  status       text        not null default 'pending'
                           check (status in ('pending', 'accepted', 'wrong_answer', 'error')),
  answer_json  jsonb,
  score        integer     check (score >= 0),
  submitted_at timestamptz not null default now(),
  evaluated_at timestamptz
);

comment on table public.submissions is
  'Each attempt a user makes on a puzzle. Grading is async; status starts at pending.';

create index submissions_user_idx   on public.submissions (user_id);
create index submissions_puzzle_idx on public.submissions (puzzle_id);
create index submissions_status_idx on public.submissions (status) where status = 'pending';

-- ------------------------------------------------------------
-- user_puzzle_status  (denormalised for fast profile / list queries)
-- ------------------------------------------------------------

create table public.user_puzzle_status (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  puzzle_id      uuid not null references public.puzzles  (id) on delete cascade,
  status         text not null default 'not_started'
                      check (status in ('not_started', 'attempted', 'solved')),
  best_score     integer check (best_score >= 0),
  first_solved_at timestamptz,
  primary key (user_id, puzzle_id)
);

comment on table public.user_puzzle_status is
  'Denormalised solved/attempted state per (user, puzzle). Updated by submission grading trigger (PR 4).';

create index user_puzzle_status_user_idx   on public.user_puzzle_status (user_id);
create index user_puzzle_status_puzzle_idx on public.user_puzzle_status (puzzle_id);

-- ------------------------------------------------------------
-- badges
-- ------------------------------------------------------------

create table public.badges (
  id          uuid    primary key default gen_random_uuid(),
  slug        citext  unique not null,
  name        text    not null,
  description text    not null default '',
  icon        text    not null default '🏆',
  condition   jsonb   not null default '{}',
  created_at  timestamptz not null default now()
);

comment on table public.badges is
  'Achievement badges. condition JSONB drives programmatic award logic (PR 4+).';

-- ------------------------------------------------------------
-- user_badges
-- ------------------------------------------------------------

create table public.user_badges (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  badge_id   uuid not null references public.badges   (id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create index user_badges_user_idx on public.user_badges (user_id);

-- ------------------------------------------------------------
-- masterclass_leads
-- ------------------------------------------------------------

create table public.masterclass_leads (
  id         uuid primary key default gen_random_uuid(),
  email      text not null,
  source     text not null default 'unknown',
  created_at timestamptz not null default now(),
  constraint masterclass_leads_email_unique unique (email)
);

comment on table public.masterclass_leads is
  'Email capture for the future Masterclass product. source records which CTA triggered the capture.';

-- ============================================================
-- Row Level Security
-- ============================================================

-- puzzles ----------------------------------------------------
alter table public.puzzles enable row level security;

-- Anyone can read published puzzles.
create policy "puzzles_select_published"
  on public.puzzles for select
  using (is_published = true);

-- Admins can read everything.
create policy "puzzles_select_admin"
  on public.puzzles for select
  to authenticated
  using (public.is_admin(auth.uid()));

-- Only admins can insert / update / delete puzzles.
create policy "puzzles_write_admin"
  on public.puzzles for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- puzzle_datasets --------------------------------------------
alter table public.puzzle_datasets enable row level security;

-- Public can read sample datasets of published puzzles.
create policy "puzzle_datasets_select_sample"
  on public.puzzle_datasets for select
  using (
    is_sample = true
    and exists (
      select 1 from public.puzzles p
      where p.id = puzzle_id and p.is_published = true
    )
  );

-- Admins can read/write everything.
create policy "puzzle_datasets_admin"
  on public.puzzle_datasets for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- submissions ------------------------------------------------
alter table public.submissions enable row level security;

create policy "submissions_select_own"
  on public.submissions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "submissions_insert_own"
  on public.submissions for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "submissions_admin"
  on public.submissions for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- user_puzzle_status -----------------------------------------
alter table public.user_puzzle_status enable row level security;

create policy "user_puzzle_status_select_own"
  on public.user_puzzle_status for select
  to authenticated
  using (auth.uid() = user_id);

create policy "user_puzzle_status_admin"
  on public.user_puzzle_status for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- badges -----------------------------------------------------
alter table public.badges enable row level security;

-- Badges are public (shown on profile pages).
create policy "badges_select_public"
  on public.badges for select
  using (true);

create policy "badges_write_admin"
  on public.badges for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- user_badges ------------------------------------------------
alter table public.user_badges enable row level security;

create policy "user_badges_select_public"
  on public.user_badges for select
  using (true);

create policy "user_badges_write_admin"
  on public.user_badges for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- masterclass_leads ------------------------------------------
alter table public.masterclass_leads enable row level security;

-- Anyone (including anon) can register their email.
create policy "masterclass_leads_insert_any"
  on public.masterclass_leads for insert
  with check (true);

-- Only admins can read the list.
create policy "masterclass_leads_select_admin"
  on public.masterclass_leads for select
  to authenticated
  using (public.is_admin(auth.uid()));
