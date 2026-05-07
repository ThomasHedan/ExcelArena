-- ============================================================
-- ExcelArena — local seed
-- Runs after migrations on `supabase db reset`.
-- Keep idempotent: every statement should be safe to re-run.
-- ============================================================

-- Nothing seeded in PR 1. PR 2 will seed admin user, sample puzzles, badges.
select 'seed.sql executed' as status;
