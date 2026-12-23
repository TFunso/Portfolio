-- Which social post brought players and buyers. Counters only for play; a purchase also keeps
-- the source of the link the buyer first arrived by. Safe to run more than once.

create table if not exists public.source_counts (
  day date not null default (now() at time zone 'utc')::date,
  source text not null check (source in ('youtube','instagram','facebook','tiktok','whatsapp','email','other')),
  content text not null default '' check (length(content) <= 40),
  event text not null check (event in ('visit','started','finished','first_finished','checkout')),
  count int not null default 0,
  primary key (day, source, content, event)
);

-- No policies: only the server (service role) can read or write it.
alter table public.source_counts enable row level security;

create or replace function public.record_source(p_event text, p_source text, p_content text)
returns void language sql security definer set search_path = public as $$
  insert into public.source_counts (day, source, content, event, count)
  values ((now() at time zone 'utc')::date, p_source, coalesce(p_content, ''), p_event, 1)
  on conflict (day, source, content, event) do update set count = public.source_counts.count + 1;
$$;

alter table public.purchases add column if not exists source text;
alter table public.purchases add column if not exists source_content text;

revoke all on function public.record_source(text, text, text) from public, anon, authenticated;
grant execute on function public.record_source(text, text, text) to service_role;
grant select, insert, update on public.source_counts to service_role;
grant select, update on public.purchases to service_role;
notify pgrst, 'reload schema';
