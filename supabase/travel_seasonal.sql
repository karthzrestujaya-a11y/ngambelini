-- NBN Travel: seasonal challenges + Friday-prayer check-ins (shared module shared/seasonal.js).
-- One entry point: public.travel_api_seasonal(p_path, p_body) returns {"status": int, "body": json}.
-- Paths: challenges/list (public; progress added when logged in), challenges/progress, challenges/claim, checkin/jumaat.
-- Progress is counted from tables that already exist (travel_places, travel_usage, travel_queue, travel_updates,
-- travel_replies, travel_points) plus the new travel_checkins. Points go to travel_points with kind 'challenge'.
-- Caps: max 50 pts per challenge, max 150 challenge pts per user per calendar month (Malaysia time).
-- Safe to run more than once. Run AFTER travel_api.sql (needs its tables + travel_points.country) and travel_pay.sql (travel_usage).

create table if not exists public.travel_challenges (
  id text primary key,
  icon text not null default '🏆',
  title_ms text not null, title_en text not null,
  desc_ms text, desc_en text,
  metric text not null check (metric in ('places_added','cert_photos','photo_posts','queue_reports','place_updates','forum_replies','towns_visited','jumaat_checkins')),
  filter text,                       -- optional comma list of categories for places_added, e.g. 'halal_restaurant'
  target int not null check (target between 1 and 50),
  pts int not null check (pts between 1 and 50),
  starts date, ends date,            -- inclusive, Malaysia dates; ignored when monthly
  monthly boolean not null default false,  -- repeats every calendar month
  countries text[] not null default '{TH,ID,MY}',
  active boolean not null default true,
  sort int not null default 100,
  created_at timestamptz not null default now());

create table if not exists public.travel_challenge_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null references public.travel_challenges(id) on delete cascade,
  period text not null,              -- 'YYYY-MM' for monthly challenges, 'once' otherwise
  pts int not null, created_at timestamptz not null default now(),
  primary key (user_id, challenge_id, period));

-- Private Friday-prayer check-ins (honour system). Never shown publicly; only counted for the owner.
create table if not exists public.travel_checkins (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('jumaat')),
  place_ref text not null, place_name text, town text, country text,
  day date not null, created_at timestamptz not null default now(),
  unique (user_id, kind, day));
create index if not exists travel_checkins_user on public.travel_checkins(user_id, kind, day);

alter table public.travel_challenges enable row level security;
alter table public.travel_challenge_claims enable row level security;
alter table public.travel_checkins enable row level security;
-- No policies: all access goes through travel_api_seasonal (security definer).

-- Seed challenges (edit/add rows later; existing ids are left untouched).
insert into public.travel_challenges(id, icon, title_ms, title_en, desc_ms, desc_en, metric, filter, target, pts, starts, ends, monthly, countries, sort) values
 ('dec26_halal3', '🍛', 'Cuti Sekolah Dis: tambah 3 tempat halal baharu', 'Dec school holidays: add 3 new halal places',
  'Di bandar yang anda lawati. Gambar kedai wajib; sijil halal dapat mata lebih.', 'In the towns you visit. Shop photo required; halal cert photo earns extra.',
  'places_added', 'halal_restaurant', 3, 30, '2026-12-01', '2026-12-31', false, '{TH,ID,MY}', 10),
 ('dec26_photo1', '📸', 'Kongsi 1 foto trip', 'Share 1 trip photo',
  'Guna "Foto & kapsyen" dalam app.', 'Use "Photo & caption" in the app.',
  'photo_posts', null, 1, 10, '2026-12-01', '2026-12-31', false, '{TH,ID,MY}', 20),
 ('dec26_queue2', '🛂', 'Lapor 2 barisan sempadan', 'Report 2 border queues',
  'Bantu kawan tahu sesak atau lancar (sempadan Malaysia–Thai).', 'Help others know jam or clear (Malaysia–Thai border).',
  'queue_reports', null, 2, 15, '2026-12-01', '2026-12-31', false, '{TH,MY}', 30),
 ('dec26_jumaat1', '🕌', 'Cuba 1 masjid baharu untuk solat Jumaat', 'Try 1 new mosque for Friday prayer',
  'Daftar masuk di "Solat Jumaat" pada hari Jumaat.', 'Check in from "Friday prayer" on a Friday.',
  'jumaat_checkins', null, 1, 10, '2026-12-01', '2026-12-31', false, '{TH,ID,MY}', 40),
 ('m_updates3', '✍', 'Kemas kini 3 tempat bulan ini', 'Update 3 places this month',
  'Waktu buka, harga atau status halal yang anda nampak sendiri.', 'Opening hours, prices or halal status you saw yourself.',
  'place_updates', null, 3, 10, null, null, true, '{TH,ID,MY}', 60),
 ('m_answers2', '💬', 'Jawab 2 soalan forum bulan ini', 'Answer 2 forum questions this month',
  'Kongsi pengalaman sebenar.', 'Share real experience.',
  'forum_replies', null, 2, 10, null, null, true, '{TH,ID,MY}', 70),
 ('jan27_mosque2', '🕌', 'Tahun baharu: tambah 2 masjid/surau', 'New year: add 2 mosques/prayer rooms',
  'Bantu musafir cari tempat solat.', 'Help travellers find a place to pray.',
  'places_added', 'mosque,prayer_room', 2, 20, '2027-01-01', '2027-01-31', false, '{TH,ID,MY}', 10),
 ('ram27_updates5', '🌙', 'Ramadan: kemas kini 5 tempat (waktu buka/sahur)', 'Ramadan: update 5 places (iftar/sahur hours)',
  'Ramai kedai tukar waktu masa Ramadan. Lapor apa yang anda nampak.', 'Many shops change hours in Ramadan. Report what you see.',
  'place_updates', null, 5, 25, '2027-02-08', '2027-03-09', false, '{TH,ID,MY}', 10),
 ('ram27_halal2', '🍽', 'Ramadan: tambah 2 tempat makan halal', 'Ramadan: add 2 halal food places',
  'Gerai bazar dan kedai sahur dialu-alukan.', 'Bazaar stalls and sahur spots welcome.',
  'places_added', 'halal_restaurant', 2, 20, '2027-02-08', '2027-03-09', false, '{TH,ID,MY}', 20),
 ('raya27_queue3', '🚗', 'Raya: lapor 3 barisan sempadan', 'Raya: report 3 border queues',
  'Musim balik kampung — laporan anda bantu ramai orang.', 'Balik kampung season — your reports help many.',
  'queue_reports', null, 3, 20, '2027-03-05', '2027-03-20', false, '{TH,MY}', 30)
on conflict (id) do nothing;

-- Counts one user's progress for a metric inside [p_from, p_to).
create or replace function public.travel_challenge_count(p_user uuid, p_metric text, p_filter text, p_from timestamptz, p_to timestamptz)
returns int language plpgsql stable security definer set search_path = public as $$
declare n int := 0; cats text[] := case when coalesce(trim(p_filter),'') = '' then null else string_to_array(replace(p_filter,' ',''), ',') end;
begin
  if p_metric = 'places_added' then
    select count(*) into n from travel_places where added_by = p_user and created_at >= p_from and created_at < p_to and not hidden and (cats is null or category = any(cats));
  elsif p_metric = 'cert_photos' then
    select count(*) into n from travel_places where added_by = p_user and created_at >= p_from and created_at < p_to and not hidden and cert_photo is not null;
  elsif p_metric = 'photo_posts' then
    select count(*) into n from travel_usage where user_id = p_user and kind = 'photo' and created_at >= p_from and created_at < p_to;
  elsif p_metric = 'queue_reports' then
    select count(*) into n from travel_queue where user_id = p_user and created_at >= p_from and created_at < p_to;
  elsif p_metric = 'place_updates' then
    select count(*) into n from travel_updates where user_id = p_user and created_at >= p_from and created_at < p_to;
  elsif p_metric = 'forum_replies' then
    select count(*) into n from travel_replies where user_id = p_user and not hidden and created_at >= p_from and created_at < p_to;
  elsif p_metric = 'towns_visited' then
    select count(distinct town) into n from travel_points where user_id = p_user and town is not null and kind <> 'challenge' and created_at >= p_from and created_at < p_to;
  elsif p_metric = 'jumaat_checkins' then
    -- only mosques this user had not checked in to before ("masjid baharu")
    select count(distinct c.place_ref) into n from travel_checkins c where c.user_id = p_user and c.kind = 'jumaat' and c.created_at >= p_from and c.created_at < p_to
      and not exists (select 1 from travel_checkins c2 where c2.user_id = p_user and c2.kind = 'jumaat' and c2.place_ref = c.place_ref and c2.created_at < p_from);
  end if;
  return coalesce(n, 0);
end $$;

create or replace function public.travel_api_seasonal(p_path text, p_body jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); tz constant text := 'Asia/Kuala_Lumpur'; month_cap constant int := 150;
  v_country text := upper(coalesce(nullif(p_body->>'country',''), ''));
  today date := (now() at time zone tz)::date;
  m_from timestamptz := date_trunc('month', now() at time zone tz) at time zone tz;
  c travel_challenges; r jsonb := '[]'::jsonb; v_from timestamptz; v_to timestamptz; v_period text; v_prog int; v_claimed boolean;
  v_used int; v_give int; v_ltz text; v_lday date; v_ref text; v_town text;
begin
  if p_path in ('challenges/list', 'challenges/progress') then
    if p_path = 'challenges/progress' and uid is null then return jsonb_build_object('status',401,'body',jsonb_build_object('error','login_required')); end if;
    for c in select * from travel_challenges where active
        and (v_country = '' or v_country = any(countries))
        and (monthly or (ends >= today - 3 and starts <= today + 14)) order by sort, id loop
      if c.monthly then v_from := m_from; v_to := (m_from at time zone tz + interval '1 month') at time zone tz; v_period := to_char(now() at time zone tz, 'YYYY-MM');
      else v_from := c.starts::timestamp at time zone tz; v_to := (c.ends + 1)::timestamp at time zone tz; v_period := 'once'; end if;
      v_prog := null; v_claimed := null;
      if uid is not null then
        v_prog := least(c.target, travel_challenge_count(uid, c.metric, c.filter, v_from, v_to));
        v_claimed := exists (select 1 from travel_challenge_claims where user_id = uid and challenge_id = c.id and period = v_period);
      end if;
      r := r || jsonb_build_array(jsonb_build_object('id',c.id,'icon',c.icon,'title_ms',c.title_ms,'title_en',c.title_en,'desc_ms',c.desc_ms,'desc_en',c.desc_en,
        'metric',c.metric,'target',c.target,'pts',c.pts,'monthly',c.monthly,'period',v_period,
        'starts', to_char(v_from at time zone tz,'YYYY-MM-DD'), 'ends', to_char((v_to at time zone tz) - interval '1 day','YYYY-MM-DD'),
        'state', case when today < (v_from at time zone tz)::date then 'soon' when today >= (v_to at time zone tz)::date then 'ended' else 'on' end,
        'progress', v_prog, 'claimed', v_claimed));
    end loop;
    return jsonb_build_object('status',200,'body',jsonb_build_object('challenges', r, 'month_cap', month_cap,
      'month_used', case when uid is null then null else (select coalesce(sum(pts),0) from travel_challenge_claims where user_id = uid and created_at >= m_from) end));
  end if;

  if uid is null then return jsonb_build_object('status',401,'body',jsonb_build_object('error','login_required')); end if;

  if p_path = 'challenges/claim' then
    select * into c from travel_challenges where id = p_body->>'id' and active;
    if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    if c.monthly then v_from := m_from; v_to := (m_from at time zone tz + interval '1 month') at time zone tz; v_period := to_char(now() at time zone tz, 'YYYY-MM');
    else
      if today < c.starts or today > c.ends + 3 then return jsonb_build_object('status',400,'body',jsonb_build_object('error','not_open')); end if;
      v_from := c.starts::timestamp at time zone tz; v_to := (c.ends + 1)::timestamp at time zone tz; v_period := 'once';
    end if;
    if exists (select 1 from travel_challenge_claims where user_id = uid and challenge_id = c.id and period = v_period) then
      return jsonb_build_object('status',409,'body',jsonb_build_object('error','already_claimed')); end if;
    if travel_challenge_count(uid, c.metric, c.filter, v_from, v_to) < c.target then
      return jsonb_build_object('status',400,'body',jsonb_build_object('error','not_done')); end if;
    perform pg_advisory_xact_lock(hashtext('travel_challenge_' || uid::text));
    select coalesce(sum(pts),0) into v_used from travel_challenge_claims where user_id = uid and created_at >= m_from;
    v_give := greatest(0, least(c.pts, month_cap - v_used));
    if v_give <= 0 then return jsonb_build_object('status',429,'body',jsonb_build_object('error','monthly_cap','cap',month_cap)); end if;
    insert into travel_challenge_claims(user_id, challenge_id, period, pts) values (uid, c.id, v_period, v_give) on conflict do nothing;
    if not found then return jsonb_build_object('status',409,'body',jsonb_build_object('error','already_claimed')); end if;
    -- travel_points.country comes from the Dec 2026 migration in travel_api.sql (run that file first).
    insert into travel_points(user_id, kind, pts, town, country) values (uid, 'challenge', v_give, nullif(left(coalesce(p_body->>'town',''),40),''),
      case when v_country in ('TH','ID','MY') then v_country else 'TH' end);
    return jsonb_build_object('status',200,'body',jsonb_build_object('ok',true,'points',v_give));

  elsif p_path = 'checkin/jumaat' then
    v_ltz := case v_country when 'TH' then 'Asia/Bangkok' when 'ID' then coalesce(nullif(p_body->>'tz',''),'Asia/Jakarta') else 'Asia/Kuala_Lumpur' end;
    if v_ltz not in ('Asia/Bangkok','Asia/Jakarta','Asia/Makassar','Asia/Jayapura','Asia/Kuala_Lumpur') then v_ltz := 'Asia/Kuala_Lumpur'; end if;
    v_lday := (now() at time zone v_ltz)::date;
    if extract(isodow from v_lday) <> 5 then return jsonb_build_object('status',400,'body',jsonb_build_object('error','not_friday')); end if;
    v_ref := left(trim(coalesce(p_body->>'place_id','')), 40); v_town := left(trim(coalesce(p_body->>'town','')), 40);
    if v_ref = '' or v_town = '' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    insert into travel_checkins(user_id, kind, place_ref, place_name, town, country, day)
      values (uid, 'jumaat', v_ref, left(p_body->>'name',80), v_town, nullif(v_country,''), v_lday) on conflict (user_id, kind, day) do nothing;
    if not found then return jsonb_build_object('status',409,'body',jsonb_build_object('error','already_today')); end if;
    return jsonb_build_object('status',200,'body',jsonb_build_object('ok',true,
      'new_mosque', not exists (select 1 from travel_checkins where user_id = uid and kind = 'jumaat' and place_ref = v_ref and day < v_lday)));
  end if;

  return jsonb_build_object('status',404,'body',jsonb_build_object('error','unknown_path'));
end $$;
revoke all on function public.travel_api_seasonal(text, jsonb) from public;
grant execute on function public.travel_api_seasonal(text, jsonb) to anon, authenticated;
revoke all on function public.travel_challenge_count(uuid, text, text, timestamptz, timestamptz) from public, anon, authenticated;
