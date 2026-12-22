-- Bible Quiz Master: database schema for Supabase.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run.
--
-- Security model: row level security is ON for every table and there are NO policies for the
-- anon or authenticated roles, so the browser cannot read or write any table directly. All data
-- goes through the app's server routes, which use the secret (service role) key and check who is
-- asking. The functions below are only executable by the service role.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- players

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role text not null default 'player' check (role in ('player', 'reviewer', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- One JSON document per player (see src/lib/progress.ts). Merged with the device copy on sign-in.
create table if not exists public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- paid access

create table if not exists public.entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null check (plan in ('premium', 'church')),
  source text not null check (source in ('code', 'stripe', 'admin')),
  expires_at timestamptz, -- null = never expires
  updated_at timestamptz not null default now()
);

-- Ebook access codes (BQM-XXXXXX-YYYYYYYY). Codes are generated offline and checked by their
-- signature; a row appears the first time a code is used. A code links to the first account that
-- redeems it, or can be used on a limited number of devices without an account.
create table if not exists public.access_codes (
  code_id text primary key,
  user_id uuid references auth.users (id) on delete set null,
  device_redemptions int not null default 0,
  revoked boolean not null default false,
  note text,
  first_redeemed_at timestamptz,
  last_redeemed_at timestamptz
);

-- Stripe checkouts already processed (makes the webhook safe to receive twice).
create table if not exists public.purchases (
  stripe_session_id text primary key,
  user_id uuid references auth.users (id) on delete set null,
  email text,
  product text not null,
  plan text not null,
  amount_total int,
  currency text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- question quality

create table if not exists public.question_reviews (
  id bigint generated always as identity primary key,
  question_id text not null,
  content_hash text not null,
  decision text not null check (decision in ('approved', 'rejected')),
  note text,
  reviewer_id uuid references auth.users (id) on delete set null,
  reviewer_name text not null,
  created_at timestamptz not null default now(),
  unique (question_id, content_hash, reviewer_id)
);
create index if not exists question_reviews_question on public.question_reviews (question_id);

create table if not exists public.question_reports (
  id bigint generated always as identity primary key,
  question_id text not null,
  message text not null check (char_length(message) <= 500),
  user_id uuid references auth.users (id) on delete set null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists question_reports_open on public.question_reports (resolved, created_at desc);

-- Anonymous per-question totals: shows which questions are hard, and which may be wrong.
create table if not exists public.answer_stats (
  question_id text primary key,
  attempts int not null default 0,
  correct int not null default 0,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- live competitions

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_id uuid references auth.users (id) on delete set null,
  host_token_hash text not null,
  title text not null,
  question_ids text[] not null,
  seed bigint not null,
  seconds_per_question int not null check (seconds_per_question between 5 and 120),
  max_players int not null,
  teams text[] not null default '{}', -- empty = everyone for themselves
  state text not null default 'lobby' check (state in ('lobby', 'question', 'reveal', 'finished')),
  current_index int not null default -1,
  question_started_at timestamptz,
  version int not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
create index if not exists competitions_expires on public.competitions (expires_at);

create table if not exists public.competition_players (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  team text,
  token_hash text not null,
  score int not null default 0,
  joined_at timestamptz not null default now(),
  unique (competition_id, name)
);

create table if not exists public.competition_answers (
  competition_id uuid not null references public.competitions (id) on delete cascade,
  player_id uuid not null references public.competition_players (id) on delete cascade,
  question_index int not null,
  answer text not null,
  correct boolean not null,
  points int not null,
  answered_ms int not null,
  primary key (player_id, question_index)
);
create index if not exists competition_answers_round on public.competition_answers (competition_id, question_index);

-- ---------------------------------------------------------------- class quizzes

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  owner_id uuid references auth.users (id) on delete set null,
  owner_token_hash text not null,
  title text not null,
  settings jsonb not null,
  question_ids text[] not null,
  seed bigint not null,
  max_submissions int not null,
  created_at timestamptz not null default now(),
  closes_at timestamptz,
  expires_at timestamptz not null default now() + interval '90 days'
);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_name text not null check (char_length(student_name) between 1 and 40),
  answers jsonb not null,
  correct int not null,
  total int not null,
  submitted_at timestamptz not null default now()
);
create index if not exists assignment_submissions_assignment on public.assignment_submissions (assignment_id, submitted_at);

-- ---------------------------------------------------------------- row level security: on, no policies

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.entitlements enable row level security;
alter table public.access_codes enable row level security;
alter table public.purchases enable row level security;
alter table public.question_reviews enable row level security;
alter table public.question_reports enable row level security;
alter table public.answer_stats enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_players enable row level security;
alter table public.competition_answers enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;

-- ---------------------------------------------------------------- functions (service role only)

-- Redeem an ebook access code. Returns: ok | revoked | expired | linked_other | needs_account | device_limit.
create or replace function public.redeem_code(p_code_id text, p_user uuid, p_max_devices int, p_days int)
returns text language plpgsql security definer set search_path = public as $$
declare
  r public.access_codes%rowtype;
begin
  insert into public.access_codes (code_id) values (p_code_id) on conflict (code_id) do nothing;
  select * into r from public.access_codes where code_id = p_code_id for update;
  if r.revoked then return 'revoked'; end if;

  if p_user is not null then
    if r.user_id = p_user then
      update public.access_codes set last_redeemed_at = now() where code_id = p_code_id;
      return 'ok';
    end if;
    if r.user_id is not null then return 'linked_other'; end if;
    update public.access_codes
      set user_id = p_user, first_redeemed_at = coalesce(first_redeemed_at, now()), last_redeemed_at = now()
      where code_id = p_code_id;
    -- Only the time left on the code: a year from its first use, not a fresh year.
    if r.first_redeemed_at is not null and r.first_redeemed_at + make_interval(days => p_days) <= now() then return 'expired'; end if;
    perform public.extend_entitlement(p_user, 'premium', 'code',
      greatest(1, p_days - floor(extract(epoch from now() - coalesce(r.first_redeemed_at, now())) / 86400)::int));
    return 'ok';
  end if;

  if r.user_id is not null then return 'needs_account'; end if;
  if r.device_redemptions >= p_max_devices then return 'device_limit'; end if;
  update public.access_codes
    set device_redemptions = device_redemptions + 1, first_redeemed_at = coalesce(first_redeemed_at, now()), last_redeemed_at = now()
    where code_id = p_code_id;
  return 'ok';
end $$;

-- Give or extend paid access. Keeps the higher plan; adds days to whatever time is left.
-- p_days null = never expires.
create or replace function public.extend_entitlement(p_user uuid, p_plan text, p_source text, p_days int)
returns void language plpgsql security definer set search_path = public as $$
declare
  e public.entitlements%rowtype;
  active boolean;
  rank_new int := case p_plan when 'church' then 2 else 1 end;
begin
  select * into e from public.entitlements where user_id = p_user for update;
  if not found then
    insert into public.entitlements (user_id, plan, source, expires_at)
      values (p_user, p_plan, p_source, case when p_days is null then null else now() + make_interval(days => p_days) end);
    return;
  end if;
  active := e.expires_at is null or e.expires_at > now();
  update public.entitlements set
    plan = case when active and (case e.plan when 'church' then 2 else 1 end) > rank_new then e.plan else p_plan end,
    source = p_source,
    expires_at = case
      when p_days is null or (active and e.expires_at is null) then null
      when active then e.expires_at + make_interval(days => p_days)
      else now() + make_interval(days => p_days)
    end,
    updated_at = now()
  where user_id = p_user;
end $$;

-- Record a Stripe checkout once. Returns false if this session was already processed.
create or replace function public.record_purchase(
  p_session text, p_user uuid, p_email text, p_product text, p_plan text, p_days int, p_amount int, p_currency text
) returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.purchases (stripe_session_id, user_id, email, product, plan, amount_total, currency)
    values (p_session, p_user, p_email, p_product, p_plan, p_amount, p_currency)
    on conflict (stripe_session_id) do nothing;
  if not found then return false; end if;
  if p_user is not null then perform public.extend_entitlement(p_user, p_plan, 'stripe', p_days); end if;
  return true;
end $$;

-- Add a batch of answers to the per-question totals. items: [{"id": "q_...", "correct": true}, ...]
create or replace function public.record_answers(items jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.answer_stats (question_id, attempts, correct, updated_at)
  select x->>'id', count(*), count(*) filter (where (x->>'correct')::boolean), now()
  from jsonb_array_elements(items) as x
  where x->>'id' ~ '^q_[0-9a-f]{10}$'
  group by x->>'id'
  on conflict (question_id) do update
    set attempts = public.answer_stats.attempts + excluded.attempts,
        correct = public.answer_stats.correct + excluded.correct,
        updated_at = now();
$$;

-- Record a competition answer once and add its points. Returns false if already answered.
create or replace function public.record_competition_answer(
  p_competition uuid, p_player uuid, p_index int, p_answer text, p_correct boolean, p_points int, p_ms int
) returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.competition_answers (competition_id, player_id, question_index, answer, correct, points, answered_ms)
    values (p_competition, p_player, p_index, p_answer, p_correct, p_points, p_ms)
    on conflict (player_id, question_index) do nothing;
  if not found then return false; end if;
  update public.competition_players set score = score + p_points where id = p_player;
  return true;
end $$;

-- Find an account by email (admin dashboard: give someone the reviewer role).
create or replace function public.user_id_by_email(p_email text)
returns uuid language sql stable security definer set search_path = public, auth as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;

-- The site's server key (service_role) reads and writes every table. Newer Supabase
-- projects don't grant this automatically. The public keys still get nothing.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;

revoke all on function public.user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.user_id_by_email(text) to service_role;
revoke all on function public.redeem_code(text, uuid, int, int) from public, anon, authenticated;
revoke all on function public.extend_entitlement(uuid, text, text, int) from public, anon, authenticated;
revoke all on function public.record_purchase(text, uuid, text, text, text, int, int, text) from public, anon, authenticated;
revoke all on function public.record_answers(jsonb) from public, anon, authenticated;
revoke all on function public.record_competition_answer(uuid, uuid, int, text, boolean, int, int) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.redeem_code(text, uuid, int, int) to service_role;
grant execute on function public.extend_entitlement(uuid, text, text, int) to service_role;
grant execute on function public.record_purchase(text, uuid, text, text, text, int, int, text) to service_role;
grant execute on function public.record_answers(jsonb) to service_role;
grant execute on function public.record_competition_answer(uuid, uuid, int, text, boolean, int, int) to service_role;
