-- Anonymous counts of finished games, one row per day + game + score range + first-game flag.
-- Stores counters only: no user, device, IP or answers. Safe to run more than once.

create table if not exists public.game_completions (
  day date not null default (now() at time zone 'utc')::date,
  game text not null check (game in ('quiz','daily','adventure','ladder','speed','verse','family','smart','compete','class')),
  band text not null check (band in ('0-39%','40-59%','60-79%','80-100%','no score')),
  first_game boolean not null default false,
  count int not null default 0,
  primary key (day, game, band, first_game)
);

-- No policies: only the server (service role) can read or write it.
alter table public.game_completions enable row level security;

create or replace function public.record_completion(p_game text, p_band text, p_first boolean)
returns void language sql security definer set search_path = public as $$
  insert into public.game_completions (day, game, band, first_game, count)
  values ((now() at time zone 'utc')::date, p_game, p_band, coalesce(p_first, false), 1)
  on conflict (day, game, band, first_game) do update set count = public.game_completions.count + 1;
$$;

revoke all on function public.record_completion(text, text, boolean) from public, anon, authenticated;
-- The server key must keep access (some projects don't grant it by default), then tell the API to see the new function.
grant execute on function public.record_completion(text, text, boolean) to service_role;
notify pgrst, 'reload schema';
