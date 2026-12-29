-- Weekly Leaderboard: nicknames and one scored quiz per player per day. Safe to run more than once.

create table if not exists public.leaderboard_players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 20),
  name_key text not null unique,            -- lower case, so "Grace" and "grace" are one name
  token_hash text not null unique,          -- the secret kept on the player's device
  user_id uuid unique references auth.users (id) on delete set null,
  hidden boolean not null default false,    -- removed from the board by an admin
  created_at timestamptz not null default now()
);

create table if not exists public.leaderboard_plays (
  player_id uuid not null references public.leaderboard_players (id) on delete cascade,
  day date not null,                        -- Pacific time
  week date not null,                       -- the Monday of that week
  answered int not null default 0,
  correct int not null default 0,
  score int not null default 0,
  shown_at timestamptz,                     -- when the open question was first shown
  primary key (player_id, day)
);
create index if not exists leaderboard_plays_week on public.leaderboard_plays (week);

-- No policies: only the server (service role) can read or write these.
alter table public.leaderboard_players enable row level security;
alter table public.leaderboard_plays enable row level security;

create or replace function public.leaderboard_standings(p_week date, p_limit int)
returns table (id uuid, name text, score bigint, days bigint, rank bigint, players bigint)
language sql stable security definer set search_path = public as $$
  with totals as (
    select p.id, p.name, sum(g.score) as score, count(*) as days
    from public.leaderboard_plays g
    join public.leaderboard_players p on p.id = g.player_id
    where g.week = p_week and not p.hidden and g.answered > 0
    group by p.id, p.name
  ), ranked as (
    select t.*, rank() over (order by t.score desc) as rank, count(*) over () as players from totals t
  )
  select id, name, score, days, rank, players from ranked order by rank, name limit p_limit;
$$;

grant select, insert, update, delete on public.leaderboard_players, public.leaderboard_plays to service_role;
revoke all on function public.leaderboard_standings(date, int) from public, anon, authenticated;
grant execute on function public.leaderboard_standings(date, int) to service_role;
notify pgrst, 'reload schema';
