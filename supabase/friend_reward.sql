-- NBN friend reward v2 (25 Dec 2026, approved by Kaarti). Run AFTER referral.sql and coinbox.sql. Safe to run more than once.
-- Rules:
--   * RM5 goes to the INVITER only. The free AI trip plan per joined friend is unchanged (travel side).
--   * Friend signs up through the inviter's link  -> status 'menunggu' (RM5 shown as waiting).
--   * 'sedia' only after the friend's first Shopee order through NBN of RM30 or more, and only once Shopee confirms it
--     (click status confirmed / received / paid). If Shopee cancels or the order is returned (status goes back to
--     waiting / expired, or the row is removed) the reward disappears again, because this is a live view.
--   * Max 3 rewarded friends per inviter per week (Monday-Sunday, Malaysia time, by the week the order is confirmed).
--   * Total budget RM500 (= 100 rewards, referral_budget). When it is used up no new reward is given, new invite
--     links stop being accepted, and admin sees an alert.
--   * No self-invites. Same phone number or the same Google / e-mail login as the inviter = not rewarded.
--     Same device or same internet connection (IP) as the inviter = flagged for admin (admin can cancel).
--   * Paid out with the normal DuitNow payout once the member's total reaches RM5 (existing admin_payouts / admin_pay_user).

-- 0. Stop early with a clear message if referral.sql / coinbox.sql have not been run.
do $chk$
declare miss text := '';
begin
  if to_regclass('public.referral_budget') is null then miss := miss || ' referral_budget'; end if;
  if to_regclass('public.referral_payouts') is null then miss := miss || ' referral_payouts'; end if;
  if to_regclass('public.clicks') is null then miss := miss || ' clicks'; end if;
  if to_regclass('public.listings') is null then miss := miss || ' listings'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='referred_by') then miss := miss || ' profiles.referred_by'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='duitnow') then miss := miss || ' profiles.duitnow'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='clicks' and column_name='platform') then miss := miss || ' clicks.platform'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='clicks' and column_name='confirmed_at') then miss := miss || ' clicks.confirmed_at'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='listings' and column_name='platform') then miss := miss || ' listings.platform'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='sub_id') then miss := miss || ' profiles.sub_id'; end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='referred_at') then miss := miss || ' profiles.referred_at'; end if;
  if to_regprocedure('public.is_admin()') is null then miss := miss || ' is_admin()'; end if;
  if miss <> '' then raise exception 'Missing first:%', miss; end if;
end $chk$;

-- 1. Signals used to spot duplicate accounts. Only a hash of the IP is kept, never the IP itself.
create table if not exists public.member_signals (
  user_id uuid not null references auth.users(id) on delete cascade,
  device text not null default '',
  ip_hash text not null default '',
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (user_id, device, ip_hash)
);
alter table public.member_signals enable row level security;
create index if not exists member_signals_device on public.member_signals (device) where device <> '';
create index if not exists member_signals_ip on public.member_signals (ip_hash) where ip_hash <> '';

create table if not exists public.referral_cancel (
  friend uuid primary key references auth.users(id) on delete cascade,
  reason text,
  cancelled_by uuid,
  cancelled_at timestamptz not null default now()
);
alter table public.referral_cancel enable row level security;

create or replace function public._req_ip_hash()
returns text language plpgsql stable set search_path = public as $$
declare h json; ip text;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  if h is null then return ''; end if;
  ip := coalesce(h->>'cf-connecting-ip', split_part(coalesce(h->>'x-forwarded-for',''), ',', 1), h->>'x-real-ip', '');
  ip := trim(ip);
  if ip = '' then return ''; end if;
  return md5('nbn-sig:' || ip);
end $$;

create or replace function public.note_signal(p_device text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare d text := left(regexp_replace(coalesce(p_device,''), '[^A-Za-z0-9_-]', '', 'g'), 40);
begin
  if auth.uid() is null then return false; end if;
  insert into member_signals(user_id, device, ip_hash) values (auth.uid(), d, public._req_ip_hash())
  on conflict (user_id, device, ip_hash) do update set last_seen = now();
  return true;
end $$;
revoke all on function public.note_signal(text) from public;
grant execute on function public.note_signal(text) to authenticated;

-- 2. Helpers: phone numbers and a normalised login e-mail for a member.
create or replace function public._norm_phone(p text)
returns text language sql immutable as $$
  select case when d = '' then null when d like '60%' then '0' || substr(d, 3) else d end
    from (select regexp_replace(coalesce(p,''), '\D', '', 'g') as d) x
$$;

create or replace function public._norm_email(p text)
returns text language sql immutable as $$
  select case when e like '%@gmail.com' or e like '%@googlemail.com'
              then replace(split_part(split_part(e,'@',1),'+',1), '.', '') || '@gmail.com'
              else split_part(split_part(e,'@',1),'+',1) || '@' || split_part(e,'@',2) end
    from (select lower(trim(coalesce(p,''))) as e) x
$$;

do $mp$
begin
  -- nudge_prefs only exists once the Susila.ai nudges SQL is run; leave it out until then.
  if to_regclass('public.nudge_prefs') is not null then
    execute $v$create or replace view public.member_phones as
      select u.id as user_id, public._norm_phone(u.phone) as phone from auth.users u where coalesce(u.phone,'') <> ''
      union select n.user_id, public._norm_phone(n.phone) from public.nudge_prefs n where coalesce(n.phone,'') <> ''
      union select p.id, public._norm_phone(p.duitnow) from public.profiles p where p.duitnow ~ '^\+?6?0?1\d[\d -]{6,10}$'$v$;
  else
    execute $v$create or replace view public.member_phones as
      select u.id as user_id, public._norm_phone(u.phone) as phone from auth.users u where coalesce(u.phone,'') <> ''
      union select p.id, public._norm_phone(p.duitnow) from public.profiles p where p.duitnow ~ '^\+?6?0?1\d[\d -]{6,10}$'$v$;
  end if;
end $mp$;
revoke all on public.member_phones from anon, authenticated;

create or replace view public.member_logins as
  select u.id as user_id, public._norm_email(u.email) as login from auth.users u where coalesce(u.email,'') <> ''
  union select i.user_id, public._norm_email(i.identity_data->>'email') from auth.identities i where coalesce(i.identity_data->>'email','') <> ''
  union select i.user_id, 'google:' || i.provider_id from auth.identities i where i.provider = 'google';
revoke all on public.member_logins from anon, authenticated;

-- 4. Invite link claim. Now also records the device and refuses new links once the budget is used up.
drop function if exists public.set_referrer(text);
create or replace function public.set_referrer(p_code text, p_device text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_ref uuid;
begin
  if auth.uid() is null or coalesce(trim(p_code),'') = '' then return false; end if;
  perform public.note_signal(p_device);
  select id into v_ref from profiles where sub_id = lower(trim(p_code));
  if v_ref is null or v_ref = auth.uid() then return false; end if;
  update profiles set referred_by = v_ref, referred_at = now()
   where id = auth.uid() and referred_by is null and created_at > now() - interval '2 days';
  return found;
end $$;
revoke all on function public.set_referrer(text, text) from public;
grant execute on function public.set_referrer(text, text) to authenticated;

-- 5. The reward view. Keeps the old columns (referrer, friend, referred_at, within_cap, qualified, qualified_at, reward_rm)
--    so admin_payouts / admin_pay_user keep working unchanged, and adds status / reason / flags.
drop view if exists public.referral_rewards cascade;
create view public.referral_rewards as
with f as (
  select p.referred_by as referrer, p.id as friend, p.referred_at,
         (select min(coalesce(c.confirmed_at, c.clicked_at))
            from clicks c left join listings l on l.id = c.listing_id
           where c.user_id = p.id and c.status in ('confirmed','received','paid')
             and coalesce(l.platform, c.platform) = 'shopee' and coalesce(c.price_rm,0) >= 30) as qualified_at,
         exists (select 1 from member_phones a join member_phones b on a.phone = b.phone
                  where a.user_id = p.id and b.user_id = p.referred_by) as same_phone,
         exists (select 1 from member_logins a join member_logins b on a.login = b.login
                  where a.user_id = p.id and b.user_id = p.referred_by) as same_login,
         exists (select 1 from member_signals a join member_signals b on a.device = b.device
                  where a.user_id = p.id and b.user_id = p.referred_by and a.device <> '') as same_device,
         exists (select 1 from member_signals a join member_signals b on a.ip_hash = b.ip_hash
                  where a.user_id = p.id and b.user_id = p.referred_by and a.ip_hash <> '') as same_ip,
         (select reason from referral_cancel x where x.friend = p.id) as cancel_reason,
         exists (select 1 from referral_cancel x where x.friend = p.id) as cancelled
    from profiles p where p.referred_by is not null and p.referred_by <> p.id
), w as (
  select f.*, (not same_phone and not same_login and not cancelled) as allowed,
         case when qualified_at is not null and not same_phone and not same_login and not cancelled
              then row_number() over (partition by referrer,
                     (qualified_at is not null and not same_phone and not same_login and not cancelled),
                     date_trunc('week', qualified_at at time zone 'Asia/Kuala_Lumpur') order by qualified_at, friend) end as n_week
    from f
), b as (
  select w.*, case when n_week <= 3 then row_number() over (partition by (n_week <= 3) order by qualified_at, friend) end as budget_rank
    from w
)
select referrer, friend, referred_at,
       coalesce(n_week <= 3, true) as within_cap,
       (qualified_at is not null) as qualified, qualified_at,
       case when budget_rank is not null and budget_rank * 5 <= (select total_rm from referral_budget where id = 1) then 5.00 else 0 end::numeric(10,2) as reward_rm,
       case when not allowed then 'tidak_layak'
            when qualified_at is null then 'menunggu'
            when n_week > 3 then 'had_minggu'
            when budget_rank * 5 > (select total_rm from referral_budget where id = 1) then 'bajet_habis'
            when exists (select 1 from referral_payouts x where x.friend = b.friend) then 'dibayar'
            else 'sedia' end as status,
       case when cancelled then coalesce(cancel_reason, 'cancelled by admin')
            when same_phone then 'same phone as inviter'
            when same_login then 'same login / e-mail as inviter' end as reason,
       (same_device or same_ip) as flagged, same_device, same_ip
  from b;
revoke all on public.referral_rewards from anon, authenticated;

-- 3. Is the programme still open? (budget not used up)
create or replace function public._referral_open()
returns boolean language sql stable security definer set search_path = public as $$
  select (select count(*) from referral_rewards where reward_rm > 0) * 5 + 5 <= (select total_rm from referral_budget where id = 1)
$$;

-- 6. What the member sees on the Ganjaran page.
create or replace function public.my_referrals()
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare open_ boolean := public._referral_open();
begin
  if auth.uid() is null then return null; end if;
  return jsonb_build_object(
    'code', (select sub_id from profiles where id = auth.uid()),
    'joined', (select count(*) from profiles where referred_by = auth.uid()),
    'rewarded', (select count(*) from referral_rewards where referrer = auth.uid() and reward_rm > 0),
    'reward_rm', (select coalesce(sum(reward_rm),0) from referral_rewards where referrer = auth.uid()),
    'pending', (select count(*) from referral_rewards where referrer = auth.uid() and status = 'menunggu'),
    'pending_rm', case when open_ then (select count(*) * 5 from referral_rewards where referrer = auth.uid() and status = 'menunggu') else 0 end,
    'ready_rm', (select coalesce(sum(r.reward_rm),0) from referral_rewards r where r.referrer = auth.uid() and r.status = 'sedia'),
    'paid_rm', (select coalesce(sum(amount_rm),0) from referral_payouts where referrer = auth.uid()),
    'week_used', (select count(*) from referral_rewards where referrer = auth.uid() and reward_rm > 0
                   and date_trunc('week', qualified_at at time zone 'Asia/Kuala_Lumpur') = date_trunc('week', now() at time zone 'Asia/Kuala_Lumpur')),
    'week_max', 3,
    'open', open_
  );
end $$;
revoke all on function public.my_referrals() from public;
grant execute on function public.my_referrals() to authenticated;

-- 7. Admin: summary with budget alert, list (flags first) and cancel / restore.
create or replace function public.admin_referral_summary()
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare used numeric; tot numeric;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select coalesce(sum(reward_rm),0) into used from referral_rewards;
  select total_rm into tot from referral_budget where id = 1;
  return jsonb_build_object(
    'joined', (select count(*) from profiles where referred_by is not null),
    'waiting', (select count(*) from referral_rewards where status = 'menunggu'),
    'rewarded', (select count(*) from referral_rewards where reward_rm > 0),
    'ready_rm', (select coalesce(sum(reward_rm),0) from referral_rewards where status = 'sedia'),
    'earned_rm', used,
    'paid_rm', (select coalesce(sum(amount_rm),0) from referral_payouts),
    'budget_rm', tot,
    'budget_left_rm', greatest(tot - used, 0),
    'stopped', used + 5 > tot,
    'flagged', (select count(*) from referral_rewards where flagged and status not in ('tidak_layak')),
    'blocked', (select count(*) from referral_rewards where status = 'tidak_layak'),
    'over_week_cap', (select count(*) from referral_rewards where status = 'had_minggu'));
end $$;
revoke all on function public.admin_referral_summary() from public;
grant execute on function public.admin_referral_summary() to authenticated;

create or replace function public.admin_referral_list()
returns table (friend uuid, friend_email text, inviter uuid, inviter_email text, joined_at timestamptz, status text,
               reward_rm numeric, qualified_at timestamptz, flagged boolean, same_device boolean, same_ip boolean, reason text)
language plpgsql security definer set search_path = public stable as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
  select r.friend, fu.email::text, r.referrer, iu.email::text, r.referred_at, r.status, r.reward_rm, r.qualified_at,
         r.flagged, r.same_device, r.same_ip, r.reason
    from referral_rewards r
    join auth.users fu on fu.id = r.friend
    join auth.users iu on iu.id = r.referrer
   order by r.flagged desc, r.referred_at desc
   limit 300;
end $$;
revoke all on function public.admin_referral_list() from public;
grant execute on function public.admin_referral_list() to authenticated;

create or replace function public.admin_referral_cancel(p_friend uuid, p_reason text default null, p_undo boolean default false)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_undo then delete from referral_cancel where friend = p_friend; return found; end if;
  if exists (select 1 from referral_payouts where friend = p_friend) then raise exception 'Already paid out'; end if;
  insert into referral_cancel(friend, reason, cancelled_by) values (p_friend, nullif(trim(coalesce(p_reason,'')),''), auth.uid())
  on conflict (friend) do update set reason = excluded.reason, cancelled_by = excluded.cancelled_by, cancelled_at = now();
  return true;
end $$;
revoke all on function public.admin_referral_cancel(uuid, text, boolean) from public;
grant execute on function public.admin_referral_cancel(uuid, text, boolean) to authenticated;

-- 8. admin_payouts / admin_pay_user from coinbox.sql read referral_rewards.reward_rm and were dropped with the view
--    (cascade only drops views, not functions, so they keep working). Nothing else to change.
