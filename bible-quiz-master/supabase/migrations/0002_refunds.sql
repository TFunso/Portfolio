-- Take paid access back when a Stripe payment is fully refunded or a dispute is lost.
-- Safe to run more than once.

alter table public.purchases add column if not exists refunded_at timestamptz;
alter table public.purchases add column if not exists refund_reason text;

-- Undo one purchase: removes the days it added and, if it was the only current Church purchase,
-- drops the plan back to Premium. Returns 'revoked', 'already' or 'unknown'.
create or replace function public.revoke_purchase(p_session text, p_days int, p_reason text)
returns text language plpgsql security definer set search_path = public as $$
declare
  p public.purchases%rowtype;
  e public.entitlements%rowtype;
begin
  select * into p from public.purchases where stripe_session_id = p_session for update;
  if not found then return 'unknown'; end if;
  if p.refunded_at is not null then return 'already'; end if;
  update public.purchases set refunded_at = now(), refund_reason = p_reason where stripe_session_id = p_session;
  if p.user_id is null then return 'revoked'; end if;

  select * into e from public.entitlements where user_id = p.user_id for update;
  if not found then return 'revoked'; end if;
  update public.entitlements set
    -- Access that never expires was given by hand (admin); leave it alone.
    expires_at = case when e.expires_at is null then null else e.expires_at - make_interval(days => p_days) end,
    plan = case
      when p.plan = 'church' and e.plan = 'church' and not exists (
        select 1 from public.purchases o
        where o.user_id = p.user_id and o.plan = 'church' and o.refunded_at is null
          and o.created_at > now() - make_interval(days => p_days)
      ) then 'premium'
      else e.plan
    end,
    updated_at = now()
  where user_id = p.user_id;
  return 'revoked';
end $$;

revoke all on function public.revoke_purchase(text, int, text) from public, anon, authenticated;
grant execute on function public.revoke_purchase(text, int, text) to service_role;
