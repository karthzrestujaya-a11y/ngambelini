-- NBN: fix "Shopee" vs "shopee" in the cash-back payout functions (30 Dec 2026). NOT RUN YET.
-- Problem: the app saves clicks.platform as both 'shopee' and 'Shopee' (extras.js), but
-- shopee_only_cashback.sql compares coalesce(c.platform,'shopee') = 'shopee' (exact case), and
-- search_taps.sql's admin_mark_received compares with lower(p_platform) without lowering the stored value.
-- So orders saved as 'Shopee' (with no listing) were left out of payouts and "mark received".
-- Fix: compare lower(listing platform, else click platform, else 'shopee'), same rule as the free-pass file.
-- Run AFTER coinbox.sql, search_taps.sql and shopee_only_cashback.sql. Safe to run more than once.

create or replace function public.nbn_click_platform(p_listing bigint, p_platform text)
returns text language sql stable set search_path = public as $$
  select lower(coalesce((select l.platform from listings l where l.id = p_listing), p_platform, 'shopee'));
$$;

create or replace function public.admin_payouts()
returns table (user_id uuid, email text, orders int, commission_rm numeric, due_rm numeric, referral_rm numeric)
language plpgsql security definer set search_path = public stable as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
  with a as (
    select c.user_id as uid, count(*)::int as n, sum(coalesce(c.commission_rm,0)) as comm
      from clicks c
     where c.status = 'received' and public.nbn_click_platform(c.listing_id, c.platform) = 'shopee'
     group by c.user_id
  ), b as (
    select r.referrer as uid, sum(r.reward_rm) as rr
      from referral_rewards r
     where r.reward_rm > 0 and not exists (select 1 from referral_payouts x where x.friend = r.friend)
     group by r.referrer
  )
  select coalesce(a.uid, b.uid), u.email::text, coalesce(a.n,0), coalesce(a.comm,0),
         round(coalesce(a.comm,0) * 0.40 + coalesce(b.rr,0), 2), coalesce(b.rr,0)
    from a full join b on a.uid = b.uid
    join auth.users u on u.id = coalesce(a.uid, b.uid)
   order by 5 desc;
end $$;
revoke all on function public.admin_payouts() from public;
grant execute on function public.admin_payouts() to authenticated;

create or replace function public.admin_pay_user(p_user uuid, p_ref text)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if coalesce(trim(p_ref),'') = '' then raise exception 'Payment reference needed'; end if;
  update clicks set status = 'paid', paid_at = now(), payout_ref = trim(p_ref)
   where user_id = p_user and status = 'received' and public.nbn_click_platform(listing_id, platform) = 'shopee';
  get diagnostics n = row_count;
  insert into referral_payouts(friend, referrer, amount_rm, payout_ref)
    select r.friend, r.referrer, r.reward_rm, trim(p_ref) from referral_rewards r
     where r.referrer = p_user and r.reward_rm > 0 and not exists (select 1 from referral_payouts x where x.friend = r.friend);
  return n;
end $$;
revoke all on function public.admin_pay_user(uuid, text) from public;
grant execute on function public.admin_pay_user(uuid, text) to authenticated;

create or replace function public.admin_mark_received(p_platform text, p_ref text, p_upto timestamptz default now())
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if lower(coalesce(p_platform,'')) not in ('shopee','lazada') then raise exception 'Platform must be shopee or lazada'; end if;
  if coalesce(trim(p_ref),'') = '' then raise exception 'Payment reference needed'; end if;
  update clicks c set status = 'received', received_at = now(), received_ref = trim(p_ref)
   where c.status = 'confirmed' and c.confirmed_at <= p_upto
     and public.nbn_click_platform(c.listing_id, c.platform) = lower(p_platform);
  get diagnostics n = row_count;
  return n;
end $$;

-- Check after running: how many received Shopee orders were missed by the old exact-case rule.
select count(*) as shopee_capital_s_orders
  from public.clicks c
 where c.platform = 'Shopee' and c.listing_id is null and c.status in ('confirmed','received','paid');
