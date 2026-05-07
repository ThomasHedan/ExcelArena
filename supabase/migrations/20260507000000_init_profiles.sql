-- ============================================================
-- ExcelArena — initial migration
-- profiles : extends auth.users with public profile + gamification fields
--
-- Forward-looking notes (do NOT remove fields):
--   * `role` already includes 'reviewer' for V2 community review pipeline.
--     In MVP only 'user' and 'admin' are used.
--   * Gamification fields (xp, level, current_streak, last_solved_at) are
--     populated by PR 4 onwards. Defaults are safe for an empty DB.
-- ============================================================

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext unique not null,
  avatar_url text,
  xp integer not null default 0,
  level integer not null default 1,
  current_streak integer not null default 0,
  role text not null default 'user'
    check (role in ('user', 'reviewer', 'admin')),
  last_solved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profiles_username_format
    check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint profiles_xp_non_negative check (xp >= 0),
  constraint profiles_level_positive check (level >= 1),
  constraint profiles_streak_non_negative check (current_streak >= 0)
);

comment on table public.profiles is
  'Public profile data, 1:1 with auth.users. Username chosen at onboarding.';
comment on column public.profiles.role is
  'user | reviewer | admin. ''reviewer'' is unused in MVP (V2 community review).';

create index profiles_role_idx on public.profiles (role);
create index profiles_xp_idx on public.profiles (xp desc);

-- ------------------------------------------------------------
-- updated_at trigger
-- ------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- Auto-create a profile row on signup.
-- The username is NOT inferred here — users pick it via /onboarding —
-- so we generate a placeholder unique username that the onboarding
-- form will replace. This keeps the FK invariant `auth.users <-> profiles`.
-- ------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username citext;
  candidate citext;
  attempt int := 0;
begin
  -- Build a deterministic placeholder from the user id (first 8 hex chars).
  base_username := 'u_' || substr(replace(new.id::text, '-', ''), 1, 8);
  candidate := base_username;

  -- Resolve collisions defensively (extremely unlikely with uuid prefix).
  while exists (select 1 from public.profiles where username = candidate) loop
    attempt := attempt + 1;
    candidate := base_username || '_' || attempt::text;
    if attempt > 5 then
      raise exception 'Could not generate placeholder username for %', new.id;
    end if;
  end loop;

  insert into public.profiles (id, username)
  values (new.id, candidate);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------

alter table public.profiles enable row level security;

-- Public read: every profile is publicly visible (for /profile/[username]
-- and the leaderboard). Sensitive data lives elsewhere.
create policy "profiles_select_public"
  on public.profiles
  for select
  using (true);

-- Owner can update their own row, but cannot escalate role.
create policy "profiles_update_self"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles p where p.id = auth.uid())
  );

-- INSERT is performed by the auth trigger (security definer); no client policy
-- needed. DELETE cascades from auth.users; no client policy needed.

-- ------------------------------------------------------------
-- Helpers
-- ------------------------------------------------------------

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = uid and role = 'admin'
  );
$$;

comment on function public.is_admin is
  'Returns true if the given user has the admin role. Used by RLS in later migrations.';
