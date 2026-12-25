-- NBN: Susila.ai WhatsApp nudges for members (25 Dec 2026). DO NOT RUN until Kaarti approves.
-- Rules live in supabase/functions/susila-nudge/rules.ts (2 a week, 1 a day, quiet hours, pause after
-- 2 unanswered, STOP). This file only stores opt-ins, the log, and gathers each member's facts.
-- ADDITIVE ONLY: new tables nudge_prefs, nudge_log; new functions; one cron job (commented out).

create table if not exists public.nudge_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text,                       -- Malaysian WhatsApp number, 601XXXXXXXX
  lang text not null default 'ms' check (lang in ('ms','en')),
  opted_in boolean not null default false,
  opted_at timestamptz,
  stopped_at timestamptz,
  paused_until timestamptz,
  unanswered int not null default 0,
  less_at timestamptz,              -- replied KURANG: 1 message a month, reward-ready only
  updated_at timestamptz not null default now());
alter table public.nudge_prefs add column if not exists less_at timestamptz;
alter table public.nudge_prefs enable row level security;
drop policy if exists "own nudge prefs" on public.nudge_prefs;
create policy "own nudge prefs" on public.nudge_prefs for select using (auth.uid() = user_id);

create table if not exists public.nudge_log (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null, key text not null, variant int not null default 0,
  text text, status text not null check (status in ('dry_run','sent','failed')),
  provider_id text, error text, answered boolean not null default false,
  created_at timestamptz not null default now());
create index if not exists nudge_log_user on public.nudge_log(user_id, created_at desc);
alter table public.nudge_log enable row level security;  -- service role only

-- Replies we got (STOP / KURANG / other), for the daily STOP-rate alarm.
create table if not exists public.nudge_replies (
  id bigserial primary key, phone text not null, action text not null check (action in ('stop','less','answered')),
  created_at timestamptz not null default now());
alter table public.nudge_replies enable row level security;

-- Global switch. paused = true stops ALL nudges (set by the STOP-rate alarm or by admin).
create table if not exists public.nudge_control (
  id int primary key default 1 check (id = 1), paused boolean not null default false, reason text, paused_at timestamptz);
insert into public.nudge_control(id) values (1) on conflict do nothing;
alter table public.nudge_control enable row level security;

-- Admin flags (shown to admin; the edge function also emails the admin when live).
create table if not exists public.nudge_alerts (
  id bigserial primary key, kind text not null, detail jsonb, created_at timestamptz not null default now(), seen boolean not null default false);
alter table public.nudge_alerts enable row level security;

-- Sign-up / settings: member ticks or unticks "send me tips on WhatsApp".
-- Phone: given number, else the WhatsApp-login number (account wa<number>@wa.ngambelini.com).
create or replace function public.nudge_optin(p_on boolean, p_phone text default null, p_lang text default 'ms')
returns void language plpgsql security definer set search_path = public as $$
declare ph text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
begin
  if auth.uid() is null then raise exception 'login'; end if;
  if ph = '' then select substring(email from '^wa(\d+)@') into ph from auth.users where id = auth.uid(); end if;
  if ph like '0%' then ph := '6' || ph; end if;
  if p_on and (ph is null or ph !~ '^601\d{8,9}$') then raise exception 'Malaysian WhatsApp number needed'; end if;
  insert into nudge_prefs(user_id, phone, lang, opted_in, opted_at, stopped_at)
    values (auth.uid(), ph, case when p_lang='en' then 'en' else 'ms' end, p_on, case when p_on then now() end, null)
  on conflict (user_id) do update set phone = coalesce(excluded.phone, nudge_prefs.phone), lang = excluded.lang,
    opted_in = p_on, opted_at = case when p_on then now() else nudge_prefs.opted_at end,
    stopped_at = case when p_on then null else nudge_prefs.stopped_at end, updated_at = now();
end $$;
grant execute on function public.nudge_optin(boolean, text, text) to authenticated;

-- Reply on the 016 line: STOP -> opted out for good; KURANG -> 1 a month, reward-ready only;
-- anything else -> counts as answered (resets the unanswered count).
create or replace function public.nudge_reply(p_phone text, p_action text)
returns void language plpgsql security definer set search_path = public as $$
declare ph text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
begin
  if p_action not in ('stop','less','answered') then raise exception 'bad action'; end if;
  insert into nudge_replies(phone, action) values (ph, p_action);
  if p_action = 'stop' then update nudge_prefs set opted_in = false, stopped_at = now(), updated_at = now() where phone = ph;
  elsif p_action = 'less' then update nudge_prefs set less_at = now(), unanswered = 0, updated_at = now() where phone = ph;
  else
    update nudge_prefs set unanswered = 0, updated_at = now() where phone = ph;
    update nudge_log set answered = true where id = (select l.id from nudge_log l join nudge_prefs p on p.user_id = l.user_id
      where p.phone = ph and l.status in ('sent','dry_run') order by l.created_at desc limit 1);
  end if;
end $$;

-- Early warning: today's (Malaysia day) sends vs STOP replies. Over 2% -> pause everything + admin flag.
create or replace function public.nudge_health()
returns jsonb language plpgsql security definer set search_path = public as $$
declare d0 timestamptz := date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur') at time zone 'Asia/Kuala_Lumpur';
  n_sent int; n_stop int; r numeric;
begin
  select count(*) into n_sent from nudge_log where status = 'sent' and created_at >= d0;
  select count(*) into n_stop from nudge_replies where action = 'stop' and created_at >= d0;
  r := case when n_sent > 0 then n_stop::numeric / n_sent else 0 end;
  if n_sent > 0 and r > 0.02 and not (select paused from nudge_control where id = 1) then
    update nudge_control set paused = true, reason = format('STOP rate %s%% today (%s of %s)', round(r*100,1), n_stop, n_sent), paused_at = now() where id = 1;
    insert into nudge_alerts(kind, detail) values ('stop_rate', jsonb_build_object('sent', n_sent, 'stops', n_stop, 'rate', r));
  end if;
  return jsonb_build_object('sent', n_sent, 'stops', n_stop, 'rate', r, 'paused', (select paused from nudge_control where id = 1));
end $$;

create or replace function public.nudge_pause(p_user uuid, p_until timestamptz)
returns void language sql security definer set search_path = public as $$
  update nudge_prefs set paused_until = p_until, unanswered = 0, updated_at = now() where user_id = p_user $$;

create or replace function public.nudge_record(p_user uuid, p_kind text, p_key text, p_variant int, p_text text,
  p_status text, p_provider text, p_error text)
returns void language sql security definer set search_path = public as $$
  insert into nudge_log(user_id, kind, key, variant, text, status, provider_id, error)
    values (p_user, p_kind, p_key, p_variant, p_text, p_status, p_provider, p_error);
  update nudge_prefs set unanswered = unanswered + case when p_status = 'sent' and p_kind <> 'reward_ready' then 1 else 0 end, updated_at = now()
    where user_id = p_user $$;

-- One row per opted-in member: member + facts + last 60 days of nudges. Member share = 60% of commission.
-- price_drop / trip / come-back deal stay null until those feeds exist (then nothing is sent for them).
create or replace function public.nudge_candidates()
returns table(member jsonb, facts jsonb, log jsonb) language sql security definer set search_path = public as $$
  select
    jsonb_build_object('id', p.user_id, 'phone', p.phone, 'lang', p.lang, 'optedIn', p.opted_in,
      'stoppedAt', extract(epoch from p.stopped_at)*1000, 'pausedUntil', extract(epoch from p.paused_until)*1000,
      'unansweredStreak', p.unanswered, 'lessAt', extract(epoch from p.less_at)*1000, 'joinedAt', extract(epoch from u.created_at)*1000,
      'lastSeen', extract(epoch from pr.last_seen)*1000,
      'name', coalesce(nullif(u.raw_user_meta_data->>'full_name',''), nullif(u.raw_user_meta_data->>'name',''), 'kawan')),
    jsonb_build_object(
      'ready', (select case when sum(c.commission_rm) > 0 then jsonb_build_object('amount', round(sum(c.commission_rm)*0.6, 2),
                 'key', 'r' || max(c.id)::text) end
               from clicks c where c.user_id = p.user_id and c.status in ('confirmed','received')),
      'waiting', (select jsonb_build_object('amount', round(coalesce(c.commission_rm, c.price_rm*0.04)*0.6, 2),
                   'item', left(coalesce(nullif(c.search_term,''), 'Shopee'), 40),
                   'since', extract(epoch from c.clicked_at)*1000, 'key', 'w' || c.id::text)
                  from clicks c where c.user_id = p.user_id and c.status = 'waiting' and coalesce(c.price_rm,0) > 0
                  order by c.clicked_at desc limit 1),
      -- price drop: the last item they tapped (listing) in 60 days; price then vs latest checked price
      'priceDrop', (select jsonb_build_object('item', left(l.title, 40), 'old', c.price_rm, 'now', lp.price_rm,
                     'link', 'https://ngambelini.com/?shop=1&utm_source=wa&utm_medium=susila', 'key', 'd' || l.id || ':' || lp.price_rm)
                    from clicks c join listings l on l.id = c.listing_id and l.hidden_reason is null
                    join lateral (select pz.price_rm from prices pz where pz.listing_id = l.id and pz.checked_at > c.clicked_at
                                  order by pz.checked_at desc limit 1) lp on true
                    where c.user_id = p.user_id and c.price_rm > 0 and c.clicked_at > now() - interval '60 days'
                    order by c.clicked_at desc limit 1),
      -- trip: town of their latest saved plan (45 days); the tip itself comes from the travel guide data in the edge function
      'tripTown', (select tp.plan->>'town' from travel_plans tp where tp.user_id = p.user_id and tp.updated_at > now() - interval '45 days'
                   and coalesce(tp.plan->>'town','') <> '' order by tp.updated_at desc limit 1),
      -- come back: the current top Shopee drop across NBN (latest price vs highest in the 14 days before, at least 5% down)
      'comebackDeal', (select jsonb_build_object('deal', left(l.title, 40) || ' sekarang RM' || trim(to_char(cur.price_rm, 'FM999990.00')) ||
                         ' (sebelum ni RM' || trim(to_char(hi.price_rm, 'FM999990.00')) || ')',
                         'link', 'https://ngambelini.com/?shop=1&utm_source=wa&utm_medium=susila', 'key', 'top' || l.id || ':' || cur.price_rm)
                       from listings l
                       join lateral (select price_rm, checked_at from prices where listing_id = l.id order by checked_at desc limit 1) cur on true
                       join lateral (select max(price_rm) price_rm from prices where listing_id = l.id
                                     and checked_at between cur.checked_at - interval '14 days' and cur.checked_at - interval '1 hour') hi on true
                       where l.platform = 'shopee' and l.hidden_reason is null and cur.checked_at > now() - interval '3 days'
                         and hi.price_rm > 0 and cur.price_rm <= hi.price_rm * 0.95
                       order by (hi.price_rm - cur.price_rm) / hi.price_rm desc limit 1)),
    coalesce((select jsonb_agg(jsonb_build_object('kind', l.kind, 'key', l.key, 'variant', l.variant,
              'at', extract(epoch from l.created_at)*1000)) from nudge_log l
              where l.user_id = p.user_id and l.created_at > now() - interval '60 days'), '[]'::jsonb)
  from nudge_prefs p
  join auth.users u on u.id = p.user_id
  left join profiles pr on pr.id = p.user_id
  where p.opted_in and p.stopped_at is null $$;
revoke all on function public.nudge_candidates() from public, anon, authenticated;

-- Hourly between 8am and 9pm MYT (00-13 UTC). Add only after Kaarti approves AND the templates are approved:
-- call the edge function the same way member_mail_kick() does (pg_net + the private key in travel_mail_config),
-- e.g.  select cron.schedule('susila-nudge-hourly', '5 0-13 * * *', $$ select public.susila_nudge_kick() $$);
