-- ============================================================
-- ExcelArena — PR 5
-- Seeds the initial set of achievement badges.
--
-- Award conditions are encoded in application code (server action
-- `submitSolution`), not in this `condition` JSONB. The column is kept
-- as a forward-looking hook for V2's declarative badge engine.
-- ============================================================

insert into public.badges (slug, name, description, icon, condition) values
  (
    'first-solve',
    'First steps',
    'Solve your very first puzzle.',
    '🌱',
    '{"trigger":"first_solve"}'::jsonb
  ),
  (
    'perfect-first-try',
    'Sharpshooter',
    'Solve a puzzle on the very first attempt.',
    '💎',
    '{"trigger":"first_solve","attempts":1}'::jsonb
  ),
  (
    'streak-3',
    'On a roll',
    'Solve a puzzle three days in a row.',
    '🔥',
    '{"trigger":"streak","threshold":3}'::jsonb
  ),
  (
    'streak-7',
    'Week warrior',
    'Solve a puzzle seven days in a row.',
    '⚡',
    '{"trigger":"streak","threshold":7}'::jsonb
  ),
  (
    'level-5',
    'Apprentice',
    'Reach level 5.',
    '⭐',
    '{"trigger":"level","threshold":5}'::jsonb
  ),
  (
    'level-10',
    'Veteran',
    'Reach level 10.',
    '🏆',
    '{"trigger":"level","threshold":10}'::jsonb
  )
on conflict (slug) do nothing;
