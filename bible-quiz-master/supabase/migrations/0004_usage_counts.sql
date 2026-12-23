-- Anonymous daily counts of games started (first answer given) and of players who came back
-- within 7 days of their first game. Counters only: no user, device, IP or answers.
-- Safe to run more than once.

create table if not exists public.usage_counts (
  day date not null default (now() at time zone 'utc')::date,
  event text not null check (event in ('started','returned')),
  game text not null check (game in ('quiz','daily','adventure','ladder','speed','verse','family','smart','compete','class')),
  count int not null default 0,
  primary key (day, event, game)
);

-- No policies: only the server (service role) can read or write it.
alter table public.usage_counts enable row level security;

create or replace function public.record_usage(p_event text, p_game text)
returns void language sql security definer set search_path = public as $$
  insert into public.usage_counts (day, event, game, count)
  values ((now() at time zone 'utc')::date, p_event, p_game, 1)
  on conflict (day, event, game) do update set count = public.usage_counts.count + 1;
$$;

revoke all on function public.record_usage(text, text) from public, anon, authenticated;
grant execute on function public.record_usage(text, text) to service_role;
grant select, insert, update on public.usage_counts to service_role;
notify pgrst, 'reload schema';
