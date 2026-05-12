-- ============================================================
-- ExcelArena — local seed
-- Runs after migrations on `supabase db reset`.
-- Keep idempotent: every statement is safe to re-run.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Q3 working-day count (easy, NETWORKDAYS)
-- ------------------------------------------------------------

insert into public.puzzles (
  slug, title, description, difficulty, xp_reward, tags,
  is_published, solve_count, success_rate
) values (
  'q3-working-day-count',
  'Q3 working-day count',
  'A French finance team needs to staff a project for Q3 2023 (July 1 – September 30).

Your task: in cell **B1**, return the number of working days in that period, **excluding weekends and the French public holidays listed in column A**.

Use `NETWORKDAYS(start, end, holidays)`. The expected answer is **63**.

| A | B |
|---|---|
| Holiday dates | *(your answer)* |
| 2023-07-14 | |
| 2023-08-15 | |

*Dates ship as ISO-8601 text. The HyperFormula engine is configured with `dateFormats: ["YYYY-MM-DD", …]` so cells like `"2023-07-14"` parse as real dates.*',
  'easy', 25, array['Date math', 'NETWORKDAYS'],
  true, 3902, 81.00
) on conflict (slug) do nothing;

insert into public.puzzle_datasets (
  puzzle_id, label, input_sheet_json, expected_output, is_sample, sort_order
)
select p.id, 'default',
  '{
    "cells": [
      {"row": 0, "col": 0, "value": "Holiday dates"},
      {"row": 1, "col": 0, "value": "2023-07-14"},
      {"row": 2, "col": 0, "value": "2023-08-15"},
      {"row": 0, "col": 1, "value": null}
    ]
  }'::jsonb,
  '{"B1": 63}'::jsonb,
  true, 0
from public.puzzles p
where p.slug = 'q3-working-day-count'
  and not exists (
    select 1 from public.puzzle_datasets d
    where d.puzzle_id = p.id and d.label = 'default'
  );

-- ------------------------------------------------------------
-- 2. Monthly pivot of sales (medium, SUMIF)
-- ------------------------------------------------------------

insert into public.puzzles (
  slug, title, description, difficulty, xp_reward, tags,
  is_published, solve_count, success_rate
) values (
  'monthly-pivot-of-sales',
  'Monthly pivot of sales by region',
  'Ten months of regional sales are listed in **A2:C11**. Fill the totals table below: for each region in column A (rows 14–16), sum every sale of that region.

Lock the source range with absolute refs so you can drag the formula down without breakage. Recommended function: `SUMIF(criteria_range, criterion, sum_range)`.

Expected totals: **EU 5600**, **US 7300**, **APAC 2450**.',
  'medium', 45, array['Pivot', 'Aggregation', 'SUMIF'],
  true, 1248, 64.00
) on conflict (slug) do nothing;

insert into public.puzzle_datasets (
  puzzle_id, label, input_sheet_json, expected_output, is_sample, sort_order
)
select p.id, 'default',
  '{
    "cells": [
      {"row": 0, "col": 0, "value": "Region"},
      {"row": 0, "col": 1, "value": "Month"},
      {"row": 0, "col": 2, "value": "Sales"},
      {"row": 1, "col": 0, "value": "EU"},   {"row": 1, "col": 1, "value": "Jan"}, {"row": 1, "col": 2, "value": 1200},
      {"row": 2, "col": 0, "value": "US"},   {"row": 2, "col": 1, "value": "Jan"}, {"row": 2, "col": 2, "value": 2400},
      {"row": 3, "col": 0, "value": "APAC"}, {"row": 3, "col": 1, "value": "Jan"}, {"row": 3, "col": 2, "value": 800},
      {"row": 4, "col": 0, "value": "EU"},   {"row": 4, "col": 1, "value": "Feb"}, {"row": 4, "col": 2, "value": 1500},
      {"row": 5, "col": 0, "value": "US"},   {"row": 5, "col": 1, "value": "Feb"}, {"row": 5, "col": 2, "value": 2100},
      {"row": 6, "col": 0, "value": "EU"},   {"row": 6, "col": 1, "value": "Mar"}, {"row": 6, "col": 2, "value": 1100},
      {"row": 7, "col": 0, "value": "APAC"}, {"row": 7, "col": 1, "value": "Mar"}, {"row": 7, "col": 2, "value": 950},
      {"row": 8, "col": 0, "value": "US"},   {"row": 8, "col": 1, "value": "Mar"}, {"row": 8, "col": 2, "value": 2800},
      {"row": 9, "col": 0, "value": "EU"},   {"row": 9, "col": 1, "value": "Apr"}, {"row": 9, "col": 2, "value": 1800},
      {"row": 10, "col": 0, "value": "APAC"},{"row": 10, "col": 1, "value": "Apr"},{"row": 10, "col": 2, "value": 700},
      {"row": 12, "col": 0, "value": "Total per region"},
      {"row": 13, "col": 0, "value": "EU"},
      {"row": 14, "col": 0, "value": "US"},
      {"row": 15, "col": 0, "value": "APAC"}
    ]
  }'::jsonb,
  '{"B14": 5600, "B15": 7300, "B16": 2450}'::jsonb,
  true, 0
from public.puzzles p
where p.slug = 'monthly-pivot-of-sales'
  and not exists (
    select 1 from public.puzzle_datasets d
    where d.puzzle_id = p.id and d.label = 'default'
  );

-- ------------------------------------------------------------
-- 3. Bidirectional client lookup (expert, XLOOKUP)
-- ------------------------------------------------------------

insert into public.puzzles (
  slug, title, description, difficulty, xp_reward, tags,
  is_published, solve_count, success_rate
) values (
  'bidirectional-client-lookup',
  'Bidirectional client lookup',
  'A small CRM table sits in **A1:D6** (ID, Name, Country, Tier). The questions in column F demand lookups in different directions — pick the right anchor / return-array pair for each.

Answer in **G2:G4**:

| F (question) | G (answer) |
|---|---|
| Country of Alpha Studio? | *(your answer — string)* |
| First client in Germany? | *(your answer — string)* |
| Tier of Delta SA?        | *(your answer — string)* |

Use `XLOOKUP(lookup_value, lookup_array, return_array)`. Exact-match by default — no `1` / `-1` shenanigans needed.',
  'expert', 120, array['Lookup', 'XLOOKUP'],
  true, 412, 28.00
) on conflict (slug) do nothing;

insert into public.puzzle_datasets (
  puzzle_id, label, input_sheet_json, expected_output, is_sample, sort_order
)
select p.id, 'default',
  '{
    "cells": [
      {"row": 0, "col": 0, "value": "ID"},      {"row": 0, "col": 1, "value": "Name"},          {"row": 0, "col": 2, "value": "Country"}, {"row": 0, "col": 3, "value": "Tier"},
      {"row": 1, "col": 0, "value": "C-001"},   {"row": 1, "col": 1, "value": "Alpha Studio"},  {"row": 1, "col": 2, "value": "France"},  {"row": 1, "col": 3, "value": "Gold"},
      {"row": 2, "col": 0, "value": "C-002"},   {"row": 2, "col": 1, "value": "Beta Corp"},     {"row": 2, "col": 2, "value": "Germany"}, {"row": 2, "col": 3, "value": "Silver"},
      {"row": 3, "col": 0, "value": "C-003"},   {"row": 3, "col": 1, "value": "Gamma Ltd"},     {"row": 3, "col": 2, "value": "France"},  {"row": 3, "col": 3, "value": "Gold"},
      {"row": 4, "col": 0, "value": "C-004"},   {"row": 4, "col": 1, "value": "Delta SA"},      {"row": 4, "col": 2, "value": "Italy"},   {"row": 4, "col": 3, "value": "Bronze"},
      {"row": 5, "col": 0, "value": "C-005"},   {"row": 5, "col": 1, "value": "Epsilon GmbH"},  {"row": 5, "col": 2, "value": "Germany"}, {"row": 5, "col": 3, "value": "Gold"},
      {"row": 0, "col": 5, "value": "Question"},                                                {"row": 0, "col": 6, "value": "Answer"},
      {"row": 1, "col": 5, "value": "Country of Alpha Studio?"},
      {"row": 2, "col": 5, "value": "First client in Germany?"},
      {"row": 3, "col": 5, "value": "Tier of Delta SA?"}
    ]
  }'::jsonb,
  '{"G2": "France", "G3": "Beta Corp", "G4": "Bronze"}'::jsonb,
  true, 0
from public.puzzles p
where p.slug = 'bidirectional-client-lookup'
  and not exists (
    select 1 from public.puzzle_datasets d
    where d.puzzle_id = p.id and d.label = 'default'
  );

-- ------------------------------------------------------------
-- 4. Commission tier calculator (medium, IFS)
-- ------------------------------------------------------------

insert into public.puzzles (
  slug, title, description, difficulty, xp_reward, tags,
  is_published, solve_count, success_rate
) values (
  'commission-tier-calculator',
  'Commission tier calculator',
  'Six salespeople and their quarterly sales sit in **A2:B7**. The commission rate follows three tiers:

| Sales bracket | Rate |
|---|---|
| < 10 000 € | 5 %  |
| < 50 000 € | 10 % |
| ≥ 50 000 € | 15 % |

Fill **C2:C7** with the matching rate as a decimal (0.05, 0.10, 0.15). Use `IFS(cond1, val1, cond2, val2, …)` — much cleaner than nested `IF`.

⚠️ HyperFormula does not treat the bare literal `TRUE` as a function. For the catch-all arm, write `B<999999999` or just sort your conditions so every value matches one explicitly (as the bracket table above already does).',
  'medium', 50, array['Conditional', 'IFS'],
  true, 2147, 72.00
) on conflict (slug) do nothing;

insert into public.puzzle_datasets (
  puzzle_id, label, input_sheet_json, expected_output, is_sample, sort_order
)
select p.id, 'default',
  '{
    "cells": [
      {"row": 0, "col": 0, "value": "Salesperson"}, {"row": 0, "col": 1, "value": "Sales (€)"}, {"row": 0, "col": 2, "value": "Commission rate"},
      {"row": 1, "col": 0, "value": "Léa"},   {"row": 1, "col": 1, "value": 8500},
      {"row": 2, "col": 0, "value": "Marc"},  {"row": 2, "col": 1, "value": 32000},
      {"row": 3, "col": 0, "value": "Inès"},  {"row": 3, "col": 1, "value": 45000},
      {"row": 4, "col": 0, "value": "Tom"},   {"row": 4, "col": 1, "value": 65000},
      {"row": 5, "col": 0, "value": "Yann"},  {"row": 5, "col": 1, "value": 12500},
      {"row": 6, "col": 0, "value": "Sara"},  {"row": 6, "col": 1, "value": 78000}
    ]
  }'::jsonb,
  '{"C2": 0.05, "C3": 0.10, "C4": 0.10, "C5": 0.15, "C6": 0.10, "C7": 0.15}'::jsonb,
  true, 0
from public.puzzles p
where p.slug = 'commission-tier-calculator'
  and not exists (
    select 1 from public.puzzle_datasets d
    where d.puzzle_id = p.id and d.label = 'default'
  );

-- ------------------------------------------------------------
-- 5. Unique customer count (hard, SUMPRODUCT)
-- ------------------------------------------------------------

insert into public.puzzles (
  slug, title, description, difficulty, xp_reward, tags,
  is_published, solve_count, success_rate
) values (
  'unique-customer-count',
  'Unique customer count',
  '15 transactions live in **A2:C16**. Customers repeat — column B has duplicates. In **B18**, return the number of distinct customers.

`UNIQUE()` is not available in this evaluator, so reach for the SUMPRODUCT idiom:

```
=SUMPRODUCT(1/COUNTIF(B2:B16, B2:B16))
```

For every row, `COUNTIF` returns the number of times that customer appears. `1 /` that, summed across the range, gives 1 per distinct value.

Expected answer: **7**.',
  'hard', 75, array['Aggregation', 'SUMPRODUCT', 'COUNTIF'],
  true, 587, 41.00
) on conflict (slug) do nothing;

insert into public.puzzle_datasets (
  puzzle_id, label, input_sheet_json, expected_output, is_sample, sort_order
)
select p.id, 'default',
  '{
    "cells": [
      {"row": 0, "col": 0, "value": "TX"},  {"row": 0, "col": 1, "value": "Cust"},   {"row": 0, "col": 2, "value": "Amt"},
      {"row": 1, "col": 0, "value": 1},     {"row": 1, "col": 1, "value": "CUST-A"}, {"row": 1, "col": 2, "value": 120},
      {"row": 2, "col": 0, "value": 2},     {"row": 2, "col": 1, "value": "CUST-B"}, {"row": 2, "col": 2, "value": 240},
      {"row": 3, "col": 0, "value": 3},     {"row": 3, "col": 1, "value": "CUST-A"}, {"row": 3, "col": 2, "value": 80},
      {"row": 4, "col": 0, "value": 4},     {"row": 4, "col": 1, "value": "CUST-C"}, {"row": 4, "col": 2, "value": 310},
      {"row": 5, "col": 0, "value": 5},     {"row": 5, "col": 1, "value": "CUST-D"}, {"row": 5, "col": 2, "value": 95},
      {"row": 6, "col": 0, "value": 6},     {"row": 6, "col": 1, "value": "CUST-A"}, {"row": 6, "col": 2, "value": 150},
      {"row": 7, "col": 0, "value": 7},     {"row": 7, "col": 1, "value": "CUST-E"}, {"row": 7, "col": 2, "value": 410},
      {"row": 8, "col": 0, "value": 8},     {"row": 8, "col": 1, "value": "CUST-B"}, {"row": 8, "col": 2, "value": 195},
      {"row": 9, "col": 0, "value": 9},     {"row": 9, "col": 1, "value": "CUST-F"}, {"row": 9, "col": 2, "value": 50},
      {"row": 10, "col": 0, "value": 10},   {"row": 10, "col": 1, "value": "CUST-C"},{"row": 10, "col": 2, "value": 270},
      {"row": 11, "col": 0, "value": 11},   {"row": 11, "col": 1, "value": "CUST-G"},{"row": 11, "col": 2, "value": 85},
      {"row": 12, "col": 0, "value": 12},   {"row": 12, "col": 1, "value": "CUST-A"},{"row": 12, "col": 2, "value": 220},
      {"row": 13, "col": 0, "value": 13},   {"row": 13, "col": 1, "value": "CUST-D"},{"row": 13, "col": 2, "value": 140},
      {"row": 14, "col": 0, "value": 14},   {"row": 14, "col": 1, "value": "CUST-E"},{"row": 14, "col": 2, "value": 360},
      {"row": 15, "col": 0, "value": 15},   {"row": 15, "col": 1, "value": "CUST-B"},{"row": 15, "col": 2, "value": 175},
      {"row": 17, "col": 0, "value": "Unique customer count"}
    ]
  }'::jsonb,
  '{"B18": 7}'::jsonb,
  true, 0
from public.puzzles p
where p.slug = 'unique-customer-count'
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
