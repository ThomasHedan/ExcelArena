-- ============================================================
-- ExcelArena — local seed
-- Runs after migrations on `supabase db reset`.
-- Keep idempotent: every statement should be safe to re-run.
-- ============================================================

-- ------------------------------------------------------------
-- Puzzle: Q3 working-day count (easy)
-- ------------------------------------------------------------

insert into public.puzzles (
  slug,
  title,
  description,
  difficulty,
  xp_reward,
  tags,
  is_published,
  solve_count,
  success_rate
)
values (
  'q3-working-day-count',
  'Q3 working-day count',
  'A French finance team needs to staff a project for Q3 2024 (July 1 – September 30).

Your task: in cell **B1**, return the number of working days in that period, **excluding weekends and the French public holidays listed in column A**.

Use `NETWORKDAYS(start, end, holidays)`. The expected answer is **63**.

**Input sheet**

| A | B |
|---|---|
| Holiday dates | *(your answer)* |
| 2024-07-14 | |
| 2024-08-15 | |

*Dates are stored as ISO-8601 text strings. NETWORKDAYS accepts them directly in the local Supabase HyperFormula instance.*',
  'easy',
  25,
  array['Date math', 'NETWORKDAYS'],
  true,
  3902,
  81.00
)
on conflict (slug) do nothing;

-- Sample dataset for the puzzle (visible to the user in the spreadsheet).
insert into public.puzzle_datasets (
  puzzle_id,
  label,
  input_sheet_json,
  expected_output,
  is_sample,
  sort_order
)
select
  p.id,
  'default',
  '{
    "cells": [
      {"row": 0, "col": 0, "value": "Holiday dates"},
      {"row": 1, "col": 0, "value": "2024-07-14"},
      {"row": 2, "col": 0, "value": "2024-08-15"},
      {"row": 0, "col": 1, "value": null}
    ]
  }'::jsonb,
  '{"B1": 63}'::jsonb,
  true,
  0
from public.puzzles p
where p.slug = 'q3-working-day-count'
  and not exists (
    select 1 from public.puzzle_datasets d
    where d.puzzle_id = p.id and d.label = 'default'
  );

-- ------------------------------------------------------------
-- Admin promotion (manual, local dev only).
--
-- After signing in and picking a username via /onboarding, run:
--   update public.profiles set role = 'admin' where username = '<your-username>';
--
-- The Admin button appears in the site header and /admin becomes accessible.
-- ------------------------------------------------------------

select 'seed.sql executed' as status;
