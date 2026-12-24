-- Funnel tracking (premium page, sign-ups, email requests, church inquiries, shares),
-- and the church inquiry form. Run after 0005. Only adds; safe to run more than once.

alter table public.source_counts drop constraint if exists source_counts_source_check;
alter table public.source_counts add constraint source_counts_source_check
  check (source in ('youtube','instagram','facebook','tiktok','whatsapp','email','share','other','direct'));
alter table public.source_counts drop constraint if exists source_counts_event_check;
alter table public.source_counts add constraint source_counts_event_check
  check (event in ('visit','started','finished','first_finished','checkout','premium_view','signup','subscribe','inquiry','share'));

-- Set once, just after the account is created, so a sign-up is never counted twice.
alter table public.profiles add column if not exists source text;
alter table public.profiles add column if not exists source_content text;

create table if not exists public.church_inquiries (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  church text not null,
  city text not null default '',
  state text not null default '',
  message text not null default '',
  source text,
  source_content text,
  handled boolean not null default false
);

-- No policies: only the server (service role) can read or write it.
alter table public.church_inquiries enable row level security;
grant select, insert, update on public.church_inquiries to service_role;
grant select, update on public.profiles to service_role;
notify pgrst, 'reload schema';
