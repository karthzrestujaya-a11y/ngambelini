-- NBN: cash back only for Shopee purchases (28 Dec 2026, decided by Kaarti).
-- Friend rewards stay (they already need the friend's first Shopee order, see friend_reward.sql).
-- Non-Shopee orders (e.g. Lazada) earn the member nothing; NBN keeps that commission.
-- Run AFTER coinbox.sql. Safe to run more than once.

create or replace function public.admin_payouts()
returns table (user_id uuid, email text, orders int, commission_rm numeric, due_rm numeric, referral_rm numeric)
language plpgsql security definer set search_path = public stable as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
  with a as (
    select c.user_id as uid, count(*)::int as n, sum(coalesce(c.commission_rm,0)) as comm
      from clicks c
     where c.status = 'received' and coalesce(c.platform, 'shopee') = 'shopee'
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
   where user_id = p_user and status = 'received' and coalesce(platform, 'shopee') = 'shopee';
  get diagnostics n = row_count;
  insert into referral_payouts(friend, referrer, amount_rm, payout_ref)
    select r.friend, r.referrer, r.reward_rm, trim(p_ref) from referral_rewards r
     where r.referrer = p_user and r.reward_rm > 0 and not exists (select 1 from referral_payouts x where x.friend = r.friend);
  return n;
end $$;
revoke all on function public.admin_pay_user(uuid, text) from public;
grant execute on function public.admin_pay_user(uuid, text) to authenticated;
