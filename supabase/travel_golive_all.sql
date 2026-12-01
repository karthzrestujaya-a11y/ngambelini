-- ===== travel_api.sql
-- NBN Travel (Thailand, Indonesia, Malaysia): community, border queue, points, convoy groups, shop listings, user ratings.
-- Community paths take body.country 'TH' (default) | 'ID' | 'MY'; rows store it and reads filter by it.
-- One entry point: public.travel_api(p_path, p_body) returns {"status": int, "body": json}.
-- Called by ngambelini.com/travel with the user's NBN login. Safe to run more than once.

create table if not exists public.travel_points (
  id bigserial primary key, user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null, pts int not null, town text, created_at timestamptz not null default now());
create index if not exists travel_points_user on public.travel_points(user_id, created_at desc);
create table if not exists public.travel_queue (
  id bigserial primary key, crossing text not null, status text not null check (status in ('jam','slow','clear')),
  user_id uuid references auth.users(id) on delete set null, created_at timestamptz not null default now());
create table if not exists public.travel_places (
  id text primary key default 'c_' || substr(md5(random()::text), 1, 10),
  name text not null, town text not null, category text not null, halal boolean, cuisine text, lat double precision, lng double precision,
  note text, added_by uuid references auth.users(id) on delete set null, added_by_name text,
  halal_status text not null default 'unknown', cert_status text not null default 'none', photo text, cert_photo text,
  hidden boolean not null default false, created_at timestamptz not null default now());
create table if not exists public.travel_updates (
  id bigserial primary key, place_id text not null, note text not null, user_id uuid, created_at timestamptz not null default now());
create table if not exists public.travel_threads (
  id text primary key default 't_' || substr(md5(random()::text), 1, 10),
  town text, topic text, lang text, title text not null, body text, user_id uuid, by_name text,
  hidden boolean not null default false, reports uuid[] not null default '{}', created_at timestamptz not null default now());
create table if not exists public.travel_replies (
  id text primary key default 'r_' || substr(md5(random()::text), 1, 10),
  thread_id text not null references public.travel_threads(id) on delete cascade, body text not null, user_id uuid, by_name text,
  up uuid[] not null default '{}', reports uuid[] not null default '{}', hidden boolean not null default false,
  created_at timestamptz not null default now());
create table if not exists public.travel_groups (
  code text primary key, name text not null, owner uuid not null, members uuid[] not null default '{}',
  msgs jsonb not null default '[]', locs jsonb not null default '{}', budget jsonb not null default '[]',
  created_at timestamptz not null default now());
create table if not exists public.travel_suggestions (
  id bigserial primary key, user_id uuid, kind text, body jsonb, created_at timestamptz not null default now());
create table if not exists public.travel_merchants (
  id text primary key default 'm_' || substr(md5(random()::text), 1, 10),
  owner uuid not null references auth.users(id) on delete cascade, owner_email text,
  name text not null, town text not null, category text not null, halal boolean not null default false, cuisine text,
  address text, phone text, line_id text, hunter_deal text, photo text, cert_photo text,
  status text not null default 'approved', cert_status text, plan text not null default 'trial',
  trial_until timestamptz not null default now() + interval '90 days', verified_until timestamptz,
  featured_until timestamptz, featured_status text, created_at timestamptz not null default now());
alter table public.travel_merchants add column if not exists lang text;

-- ---------- migration (Dec 2026): one community for Thailand, Indonesia and Malaysia ----------
-- Every community row carries its country ('TH' default, 'ID', 'MY'). Existing rows are Thai, so the
-- column default backfills them. Points and levels stay global per user; boards and crowns are per town.
do $$ declare t text; begin
  foreach t in array array['travel_points','travel_places','travel_updates','travel_threads','travel_merchants'] loop
    execute format('alter table public.%I add column if not exists country text not null default %L', t, 'TH');
    execute format('update public.%I set country = %L where country is null or country not in (%L,%L,%L)', t, 'TH', 'TH', 'ID', 'MY');
  end loop; end $$;
create index if not exists travel_places_cc_town on public.travel_places(country, town);
create index if not exists travel_threads_cc_town on public.travel_threads(country, town, created_at desc);
create index if not exists travel_points_cc_town on public.travel_points(country, town, created_at);
create index if not exists travel_merchants_cc_town on public.travel_merchants(country, town);
-- NBN user ratings: one thumbs up/down per user per place ("Sedap / Tak sedap"). place_id is any place id
-- (data-file id like ID01001 / MY01001 / Thai id, community c_..., shop m_...). No points for voting.
create table if not exists public.travel_ratings (
  place_id text not null, user_id uuid not null references auth.users(id) on delete cascade,
  country text not null default 'TH', town text, vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (place_id, user_id));
create index if not exists travel_ratings_cc_town on public.travel_ratings(country, town);

do $$ declare t text; begin
  foreach t in array array['travel_points','travel_queue','travel_places','travel_updates','travel_threads','travel_replies','travel_groups','travel_suggestions','travel_merchants','travel_ratings'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop; end $$;
-- No policies: all access goes through travel_api (security definer).

create or replace function public.travel_name(p uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(raw_user_meta_data->>'full_name',''), nullif(raw_user_meta_data->>'name',''), split_part(email,'@',1)) from auth.users where id = p $$;

-- Old 3-argument version is replaced by one with a country (a second overload would make calls ambiguous).
drop function if exists public.travel_award(uuid, text, text);
create or replace function public.travel_award(p_user uuid, p_kind text, p_town text, p_country text default 'TH') returns jsonb
language plpgsql security definer set search_path = public as $$
declare want int; got int; places int; certs int; give int;
begin
  want := case p_kind when 'new_place' then 10 when 'cert_photo' then 20 when 'update' then 5 when 'upvoted_answer' then 2 else 0 end;
  select coalesce(sum(pts),0), count(*) filter (where kind='new_place'), count(*) filter (where kind='cert_photo') into got, places, certs
    from travel_points where user_id = p_user and kind <> 'challenge' and created_at >= date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur') at time zone 'Asia/Kuala_Lumpur';
  if p_kind = 'new_place' and places >= 5 then return jsonb_build_object('ok', false, 'reason', 'daily_places'); end if;
  if p_kind = 'cert_photo' and certs >= 3 then return jsonb_build_object('ok', false, 'reason', 'daily_certs'); end if;
  give := greatest(0, least(want, 50 - got));
  insert into travel_points(user_id, kind, pts, town, country) values (p_user, p_kind, give, p_town,
    case when p_country in ('TH','ID','MY') then p_country else 'TH' end);
  return jsonb_build_object('ok', true, 'points', give);
end $$;

create or replace function public.travel_level(p int) returns text language sql immutable as $$
  select case when p >= 1500 then 'Gold' when p >= 500 then 'Silver' when p >= 100 then 'Bronze' else null end $$;

create or replace function public.travel_api(p_path text, p_body jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); nm text; r jsonb; n int; v_town text; v_text text; v_title text; t record; g travel_groups;
  pass boolean; k text; v_cc text; v_lat float8; v_lng float8;
  bad text[] := array['scam link','judi','bet now','porn','bodoh','babi kau'];
  ok constant jsonb := '{"ok":true}';
begin
  if uid is not null then nm := travel_name(uid); end if;
  -- Country of the app calling ('TH' Thailand default, 'ID' Indonesia, 'MY' Malaysia).
  v_cc := upper(coalesce(nullif(p_body->>'country',''), 'TH'));
  if v_cc not in ('TH','ID','MY') then v_cc := 'TH'; end if;
  select coalesce((select pass_until > now() from travel_profiles where user_id = uid), false) into pass;

  -- ---------- public reads ----------
  if p_path = 'queue' then
    select coalesce(jsonb_object_agg(crossing, jsonb_build_object('status',
        case when wj >= ws and wj >= wc then 'jam' when ws >= wc then 'slow' else 'clear' end, 'reports', cnt, 'minutes_ago', mins)), '{}') into r from (
      select crossing, count(*) cnt, round(extract(epoch from now() - max(created_at)) / 60)::int mins,
        sum(case when status='jam' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) wj,
        sum(case when status='slow' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) ws,
        sum(case when status='clear' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) wc
      from travel_queue where created_at > now() - interval '3 hours' group by crossing) x;
    return jsonb_build_object('status', 200, 'body', r);
  elsif p_path = 'places/community' then
    select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'town',town,'category',category,'halal',halal,'cuisine',cuisine,'lat',lat,'lng',lng,
      'note',note,'added_by_name',added_by_name,'halal_status',halal_status,'cert_status',cert_status,'has_photo',photo is not null,'source','community','country',country) order by created_at desc), '[]')
      into r from travel_places where not hidden and country = v_cc and (p_body->>'town' is null or town = p_body->>'town');
    return jsonb_build_object('status', 200, 'body', r);
  elsif p_path = 'forum' then
    select coalesce(jsonb_agg(jsonb_build_object('id',th.id,'town',th.town,'topic',th.topic,'lang',th.lang,'title',th.title,'text',th.body,'by',th.user_id,'by_name',th.by_name,
      't', (extract(epoch from th.created_at)*1000)::bigint,
      'replies', coalesce((select jsonb_agg(jsonb_build_object('id',rp.id,'text',rp.body,'by',rp.user_id,'by_name',rp.by_name,'t',(extract(epoch from rp.created_at)*1000)::bigint,
        'up', to_jsonb(rp.up)) order by rp.created_at) from travel_replies rp where rp.thread_id = th.id and not rp.hidden), '[]')) order by th.created_at desc), '[]')
      into r from (select * from travel_threads where not hidden and country = v_cc
        and (p_body->>'town' is null or town = p_body->>'town') and (p_body->>'topic' is null or topic = p_body->>'topic')
        and (p_body->>'lang' is null or coalesce(lang,'ms') = p_body->>'lang') order by created_at desc limit 100) th;
    return jsonb_build_object('status', 200, 'body', r);
  elsif p_path = 'leaderboard' then
    v_town := nullif(p_body->>'town','');
    return jsonb_build_object('status', 200, 'body', jsonb_build_object(
      'month', to_char(now() at time zone 'Asia/Kuala_Lumpur','YYYY-MM'), 'country', v_cc,
      'top', coalesce((select jsonb_agg(x order by x->>'pts' desc) from (select jsonb_build_object('id',user_id,'name',travel_name(user_id),'pts',sum(pts),
          'level', travel_level((select coalesce(sum(pts),0)::int from travel_points p2 where p2.user_id = p.user_id))) x
        from travel_points p where created_at >= date_trunc('month', now()) and country = v_cc and (v_town is null or town = v_town) group by user_id having sum(pts) > 0 order by sum(pts) desc limit 10) s), '[]'),
      'crowns', coalesce((select jsonb_agg(jsonb_build_object('town',town,'user_id',user_id,'name',travel_name(user_id),'title','Raja ' || town)) from (
        select distinct on (town) town, user_id from (select town, user_id, sum(pts) s from travel_points where created_at >= date_trunc('month', now()) and country = v_cc and town is not null group by town, user_id) a order by town, s desc) c), '[]'),
      'hall_of_fame', coalesce((select jsonb_agg(jsonb_build_object('name',travel_name(user_id),'pts',s) order by s desc) from (
        select user_id, sum(pts) s from travel_points where created_at >= date_trunc('year', now()) group by user_id order by s desc limit 10) h), '[]')));
  elsif p_path = 'merchant/listings' then
    select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'town',town,'category',category,'halal',halal,'cuisine',cuisine,
      'halal_status', case when not halal then 'n/a' when cert_status='approved' then 'certified' else 'unknown' end,
      'area_address',coalesce(address,''),'featured',coalesce(featured_until > now(), false),'hunter_deal',coalesce(hunter_deal,''),'has_photo',photo is not null,'source','merchant')
      order by coalesce(featured_until > now(), false) desc, name), '[]') into r
      -- Town names never repeat across TH/ID/MY, so a town match is enough (also covers shops saved before
      -- the country column, or by a merchant page that does not send country). Without a town: filter by country.
      from travel_merchants where status = 'approved' and (case when p_body->>'town' is null then country = v_cc else lower(town) = lower(p_body->>'town') end);
    return jsonb_build_object('status', 200, 'body', r);
  elsif p_path = 'places/ratings' then
    -- NBN user ratings for one town: {"counts": {place_id: {"up": n, "down": n}}, "mine": {place_id: 1|-1}} ("mine" only when logged in)
    v_town := nullif(p_body->>'town','');
    if v_town is null then return jsonb_build_object('status',400,'body',jsonb_build_object('error','town_required')); end if;
    return jsonb_build_object('status', 200, 'body', jsonb_build_object(
      'counts', coalesce((select jsonb_object_agg(place_id, jsonb_build_object('up', up, 'down', down)) from (
        select place_id, count(*) filter (where vote = 1) up, count(*) filter (where vote = -1) down
        from travel_ratings where country = v_cc and town = v_town group by place_id) c), '{}'),
      'mine', case when uid is null then '{}'::jsonb else coalesce((select jsonb_object_agg(place_id, vote)
        from travel_ratings where user_id = uid and country = v_cc and town = v_town), '{}') end));
  end if;

  -- ---------- everything below needs login ----------
  if uid is null then return jsonb_build_object('status', 401, 'body', jsonb_build_object('error','login_required')); end if;

  if p_path = 'me' then
    select coalesce(sum(pts),0) into n from travel_points where user_id = uid;
    return jsonb_build_object('status', 200, 'body', jsonb_build_object('points', n, 'level', travel_level(n),
      'places_added', (select count(*) from travel_places where added_by = uid), 'name', nm));

  elsif p_path = 'queue/report' then
    if p_body->>'status' not in ('jam','slow','clear') or coalesce(p_body->>'crossing','') = '' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    if exists (select 1 from travel_queue where user_id = uid and crossing = p_body->>'crossing' and created_at > now() - interval '10 minutes') then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','wait_10_min')); end if;
    insert into travel_queue(crossing, status, user_id) values (left(p_body->>'crossing',10), p_body->>'status', uid);
    return jsonb_build_object('status',200,'body',ok);

  elsif p_path = 'places/add' then
    v_title := left(trim(p_body->>'name'), 80); v_town := left(trim(p_body->>'town'), 40);
    if coalesce(v_title,'') = '' or coalesce(v_town,'') = '' or coalesce(p_body->>'photo','') = '' then
      return jsonb_build_object('status',400,'body',jsonb_build_object('error','name_town_photo_required')); end if;
    if exists (select 1 from travel_places where country = v_cc and town = v_town and regexp_replace(lower(name),'[^a-z0-9]','','g') = regexp_replace(lower(v_title),'[^a-z0-9]','','g')) then
      return jsonb_build_object('status',409,'body',jsonb_build_object('error','duplicate')); end if;
    -- optional exact spot (e.g. "add a place here" on the map); ignored if not a valid coordinate
    v_lat := case when p_body->>'lat' ~ '^\s*-?[0-9]+(\.[0-9]+)?\s*$' then (p_body->>'lat')::float8 end;
    v_lng := case when p_body->>'lng' ~ '^\s*-?[0-9]+(\.[0-9]+)?\s*$' then (p_body->>'lng')::float8 end;
    if v_lat is null or v_lng is null or abs(v_lat) > 90 or abs(v_lng) > 180 then v_lat := null; v_lng := null; end if;
    r := travel_award(uid, 'new_place', v_town, v_cc);
    if not (r->>'ok')::boolean then return jsonb_build_object('status',429,'body',jsonb_build_object('error', r->>'reason')); end if;
    n := (r->>'points')::int; k := left(coalesce(nullif(p_body->>'category',''),'halal_restaurant'), 30);
    insert into travel_places(name, town, category, halal, cuisine, lat, lng, note, added_by, added_by_name, halal_status, photo, country)
      values (v_title, v_town, k, case k when 'halal_restaurant' then true when 'restaurant' then false else null end,
        case when p_body->>'cuisine' in ('malay','siam','chinese','indian','western','indonesian','padang','local') then p_body->>'cuisine' else '' end,
        v_lat, v_lng, left(p_body->>'note',300), uid, nm,
        case when k = 'halal_restaurant' then 'unknown' else 'n/a' end, left(p_body->>'photo', 1500000), v_cc) returning id into v_text;
    if coalesce(p_body->>'cert_photo','') <> '' and k = 'halal_restaurant' then
      r := travel_award(uid, 'cert_photo', v_town, v_cc);
      if (r->>'ok')::boolean then update travel_places set cert_photo = left(p_body->>'cert_photo',1500000), cert_status = 'pending' where id = v_text; n := n + (r->>'points')::int; end if;
    end if;
    return jsonb_build_object('status',200,'body',jsonb_build_object('place', jsonb_build_object('id',v_text,'name',v_title,'town',v_town,'country',v_cc,'lat',v_lat,'lng',v_lng), 'points', n));

  elsif p_path = 'places/update' then
    if coalesce(p_body->>'note','') = '' or coalesce(p_body->>'place_id','') = '' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    insert into travel_updates(place_id, note, user_id, country) values (left(p_body->>'place_id',20), left(p_body->>'note',300), uid, v_cc);
    r := travel_award(uid, 'update', left(p_body->>'town',40), v_cc);
    return jsonb_build_object('status',200,'body',jsonb_build_object('points', coalesce((r->>'points')::int,0)));

  elsif p_path in ('forum/thread','forum/reply') then
    v_text := left(trim(coalesce(p_body->>'text','')), 1500); v_title := left(trim(coalesce(p_body->>'title','')), 120);
    if exists (select 1 from unnest(bad) b where position(b in lower(v_title || ' ' || v_text)) > 0) then
      return jsonb_build_object('status',422,'body',jsonb_build_object('error','moderation')); end if;
    if p_path = 'forum/thread' then
      if v_title = '' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','title_required')); end if;
      insert into travel_threads(town, topic, lang, title, body, user_id, by_name, country) values (left(p_body->>'town',40), coalesce(left(p_body->>'topic',20),'food'),
        case when p_body->>'lang' in ('ms','en','zh','ta') then p_body->>'lang' else 'ms' end, v_title, v_text, uid, nm, v_cc) returning id into k;
      return jsonb_build_object('status',200,'body',jsonb_build_object('id',k));
    else
      if v_text = '' or not exists (select 1 from travel_threads where id = p_body->>'thread_id') then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
      insert into travel_replies(thread_id, body, user_id, by_name) values (p_body->>'thread_id', v_text, uid, nm) returning id into k;
      return jsonb_build_object('status',200,'body',jsonb_build_object('id',k));
    end if;

  elsif p_path = 'forum/upvote' then
    select rp.*, th.town tt, th.country tc into t from travel_replies rp join travel_threads th on th.id = rp.thread_id where rp.id = p_body->>'reply_id';
    if not found or t.user_id = uid or uid = any(t.up) then return jsonb_build_object('status',400,'body',jsonb_build_object('error','not_allowed')); end if;
    update travel_replies set up = up || uid where id = t.id;
    if t.user_id is not null then perform travel_award(t.user_id, 'upvoted_answer', t.tt, t.tc); end if;
    return jsonb_build_object('status',200,'body',jsonb_build_object('up', cardinality(t.up) + 1));

  elsif p_path = 'forum/report' then
    if coalesce(p_body->>'reply_id','') <> '' then
      update travel_replies set reports = case when uid = any(reports) then reports else reports || uid end where id = p_body->>'reply_id';
      update travel_replies set hidden = true where id = p_body->>'reply_id' and cardinality(reports) >= 3;
    else
      update travel_threads set reports = case when uid = any(reports) then reports else reports || uid end where id = p_body->>'thread_id';
      update travel_threads set hidden = true where id = p_body->>'thread_id' and cardinality(reports) >= 3;
    end if;
    return jsonb_build_object('status',200,'body',ok);

  elsif p_path = 'places/rate' then
    -- body: {place_id, town, country, vote: 1 (Sedap) | -1 (Tak sedap) | 0 (remove)}. One vote per user per place.
    k := left(coalesce(p_body->>'place_id',''), 40); v_town := left(trim(coalesce(p_body->>'town','')), 40);
    if k !~ '^[A-Za-z0-9_.:-]+$' or v_town = '' or coalesce(p_body->>'vote','') not in ('1','-1','0') then
      return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    if p_body->>'vote' = '0' then
      delete from travel_ratings where place_id = k and user_id = uid;
    else
      if (select count(*) from travel_ratings where user_id = uid and updated_at > now() - interval '1 day') >= 100 then
        return jsonb_build_object('status',429,'body',jsonb_build_object('error','daily_ratings')); end if;
      insert into travel_ratings(place_id, user_id, country, town, vote) values (k, uid, v_cc, v_town, (p_body->>'vote')::smallint)
        on conflict (place_id, user_id) do update set vote = excluded.vote, updated_at = now();
    end if;
    return jsonb_build_object('status',200,'body',jsonb_build_object('place_id', k,
      'up', (select count(*) from travel_ratings where place_id = k and vote = 1),
      'down', (select count(*) from travel_ratings where place_id = k and vote = -1),
      'mine', coalesce((select vote from travel_ratings where place_id = k and user_id = uid), 0)));

  elsif p_path = 'suggest' then
    insert into travel_suggestions(user_id, kind, body) values (uid, left(p_body->>'kind',30), p_body);
    return jsonb_build_object('status',200,'body',ok);

  -- ---------- convoy + group chat (Trip Pass) ----------
  elsif p_path = 'group/create' then
    if not pass then return jsonb_build_object('status',402,'body',jsonb_build_object('error','pass_required','reason','convoy')); end if;
    k := upper(substr(md5(random()::text), 1, 6));
    insert into travel_groups(code, name, owner, members) values (k, coalesce(nullif(left(p_body->>'name',60),''),'Trip'), uid, array[uid]);
    return jsonb_build_object('status',200,'body',jsonb_build_object('code',k,'name',coalesce(nullif(left(p_body->>'name',60),''),'Trip')));
  elsif p_path like 'group/%' then
    select * into g from travel_groups where code = upper(left(coalesce(p_body->>'code',''),10));
    if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    if p_path = 'group/join' then
      update travel_groups set members = case when uid = any(members) then members else members || uid end where code = g.code;
      return jsonb_build_object('status',200,'body',jsonb_build_object('code',g.code,'name',g.name));
    end if;
    if not uid = any(g.members) then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    if p_path = 'group/loc' then
      update travel_groups set locs = locs || jsonb_build_object(uid::text, jsonb_build_object('lat',(p_body->>'lat')::float8,'lng',(p_body->>'lng')::float8,'t',now())) where code = g.code;
    elsif p_path = 'group/msg' then
      if coalesce(trim(p_body->>'text'),'') = '' then return jsonb_build_object('status',400,'body','{}'::jsonb); end if;
      update travel_groups set msgs = (case when jsonb_array_length(msgs) >= 200 then msgs - 0 else msgs end) || jsonb_build_array(jsonb_build_object('by',nm,'text',left(p_body->>'text',500),'t',(extract(epoch from now())*1000)::bigint)) where code = g.code;
    elsif p_path = 'group/spend' then
      if coalesce((p_body->>'amount')::numeric, 0) <= 0 then return jsonb_build_object('status',400,'body','{}'::jsonb); end if;
      update travel_groups set budget = budget || jsonb_build_array(jsonb_build_object('by',nm,'what',left(p_body->>'what',60),'amount',round((p_body->>'amount')::numeric,2))) where code = g.code;
    elsif p_path = 'group/get' then
      return jsonb_build_object('status',200,'body',jsonb_build_object('code',g.code,'name',g.name,
        'members', (select jsonb_agg(jsonb_build_object('id',m,'name',travel_name(m))) from unnest(g.members) m),
        'locs', coalesce((select jsonb_agg(jsonb_build_object('id',e.key,'name',travel_name(e.key::uuid),'lat',(e.value->>'lat')::float8,'lng',(e.value->>'lng')::float8,
            'minutes_ago', round(extract(epoch from now() - (e.value->>'t')::timestamptz)/60))) from jsonb_each(g.locs) e where (e.value->>'t')::timestamptz > now() - interval '2 hours'), '[]'),
        'msgs', (select coalesce(jsonb_agg(x), '[]') from (select x from jsonb_array_elements(g.msgs) x offset greatest(0, jsonb_array_length(g.msgs) - 100)) y),
        'budget', g.budget));
    end if;
    return jsonb_build_object('status',200,'body',ok);

  -- ---------- shops (merchant sign-up) ----------
  elsif p_path = 'merchant/me' then
    return jsonb_build_object('status',200,'body',jsonb_build_object('name', nm, 'email', (select email from auth.users where id = uid),
      'pricing', jsonb_build_object('trial_days',90,'verified_thb_year',500,'featured_thb_month',500,'featured_slots_per_section',3),
      'shops', coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'town',town,'category',category,'halal',halal,'cuisine',cuisine,'address',address,'phone',phone,
        'line_id',line_id,'hunter_deal',hunter_deal,'has_photo',photo is not null,'has_cert',cert_photo is not null,'cert_status',cert_status,'status',status,'plan',plan,
        'trial_until',trial_until,'trial_until_date',to_char(trial_until at time zone 'Asia/Kuala_Lumpur','YYYY-MM-DD'),'verified_until',verified_until,
        'featured',coalesce(featured_until > now(),false),'featured_until',featured_until,'featured_status',featured_status,
        'section', case when halal then 'halal' else 'nonhalal' end, 'country', country) order by created_at) from travel_merchants where owner = uid), '[]')));
  elsif p_path = 'merchant/shop' then
    v_title := left(trim(coalesce(p_body->>'name','')), 80); v_town := left(trim(coalesce(p_body->>'town','')), 40);
    if v_title = '' or v_town = '' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','name_town_required')); end if;
    if coalesce(p_body->>'id','') <> '' then
      update travel_merchants set name = v_title, town = v_town,
        country = case when upper(coalesce(p_body->>'country','')) in ('TH','ID','MY') then v_cc else country end, category = coalesce(left(p_body->>'category',30), category),
        halal = coalesce((p_body->>'halal')::boolean, false), cuisine = left(p_body->>'cuisine',20), address = left(p_body->>'address',200),
        phone = left(p_body->>'phone',30), line_id = left(p_body->>'line_id',60), hunter_deal = left(p_body->>'hunter_deal',200),
        lang = case when p_body->>'lang' in ('th','ms','en','id') then p_body->>'lang' else lang end,
        photo = coalesce(left(nullif(p_body->>'photo',''),1500000), photo),
        cert_photo = case when coalesce((p_body->>'halal')::boolean,false) then coalesce(left(nullif(p_body->>'cert_photo',''),1500000), cert_photo) else null end,
        cert_status = case when not coalesce((p_body->>'halal')::boolean,false) then null when coalesce(p_body->>'cert_photo','') <> '' then 'pending' else cert_status end,
        featured_until = case when halal is distinct from coalesce((p_body->>'halal')::boolean,false) then null else featured_until end,
        featured_status = case when halal is distinct from coalesce((p_body->>'halal')::boolean,false) then null else featured_status end
        where id = p_body->>'id' and owner = uid;
      if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    else
      if (select count(*) from travel_merchants where owner = uid) >= 10 then return jsonb_build_object('status',429,'body',jsonb_build_object('error','too_many_shops')); end if;
      insert into travel_merchants(owner, owner_email, name, town, category, halal, cuisine, address, phone, line_id, hunter_deal, photo, cert_photo, cert_status, country, lang)
        values (uid, (select email from auth.users where id = uid), v_title, v_town, coalesce(left(p_body->>'category',30),'other'), coalesce((p_body->>'halal')::boolean,false),
          left(p_body->>'cuisine',20), left(p_body->>'address',200), left(p_body->>'phone',30), left(p_body->>'line_id',60), left(p_body->>'hunter_deal',200),
          left(nullif(p_body->>'photo',''),1500000), case when coalesce((p_body->>'halal')::boolean,false) then left(nullif(p_body->>'cert_photo',''),1500000) end,
          case when coalesce((p_body->>'halal')::boolean,false) and coalesce(p_body->>'cert_photo','') <> '' then 'pending' end, v_cc,
          case when p_body->>'lang' in ('th','ms','en','id') then p_body->>'lang' end);
    end if;
    return jsonb_build_object('status',200,'body',ok);
  elsif p_path = 'merchant/featured-request' then
    select * into t from travel_merchants where id = p_body->>'shop_id' and owner = uid;
    if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    if t.featured_until > now() then return jsonb_build_object('status',400,'body',jsonb_build_object('error','already_featured')); end if;
    if (select count(*) from travel_merchants where country = t.country and town = t.town and halal = t.halal and (featured_until > now() or featured_status = 'requested')) >= 3 then
      return jsonb_build_object('status',409,'body',jsonb_build_object('error','slots_full')); end if;
    update travel_merchants set featured_status = 'requested' where id = t.id;
    return jsonb_build_object('status',200,'body',jsonb_build_object('ok',true,'status','requested','price_thb_month',500));
  end if;

  return jsonb_build_object('status',404,'body',jsonb_build_object('error','unknown_path'));
end $$;
revoke all on function public.travel_api(text, jsonb) from public;
grant execute on function public.travel_api(text, jsonb) to anon, authenticated;
revoke all on function public.travel_award(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.travel_name(uuid) from public, anon, authenticated;

-- ===== travel_group.sql
-- NBN Travel (TH / ID / MY): trip groups (convoy, chat, split bill, shared trip plan) + two-way border queues.
-- One entry point: public.travel_api_group(p_path, p_body) returns {"status": int, "body": json}.
-- Serves /api/group/* and /api/queue* (static.js routes these prefixes here instead of travel_api).
-- Starts from the group/* and queue logic in travel_api.sql so Thailand keeps working unchanged. Safe to run more than once.
--
-- Paths
--   queue              (public)  legacy Thai view: {crossing: {status jam|slow|clear, reports, minutes_ago}}  ('go' direction, 3 h window)
--   queue/v2           (public)  {crossing: {go|back: {status clear|slow|jam|closed, reports, minutes_ago, last:[{status,minutes_ago}]}}}
--   queue/report       (anon ok) {crossing, status clear|slow|jam|closed (or lancar|sederhana|sesak|tutup), dir go|back, device}
--   group/create       (login + Trip Pass) {name, country}
--   group/join | group/get | group/mine | group/leave
--   group/loc          {code, lat, lng, hours<=24}   opt-in live location, auto-expires (max 24 h)
--   group/loc/stop     {code}
--   group/msg          {code, text}
--   group/spend        {code, what, amount}      group/spend/del {code, idx}  (own entries or owner)
--   group/plan/set     {code, plan}   owner only; plan = {title, days:[{day,title,items:[{time,title,note,place_id}]}], tips}
--   group/plan/clear   {code}         owner only
--   group/plan/tick    {code, key "d-i", done}
--   group/plan/note    {code, key "d-i", text}

-- ---------- tables ----------
create table if not exists public.travel_groups (
  code text primary key, name text not null, owner uuid not null, members uuid[] not null default '{}',
  msgs jsonb not null default '[]', locs jsonb not null default '{}', budget jsonb not null default '[]',
  created_at timestamptz not null default now());
alter table public.travel_groups add column if not exists country text;
alter table public.travel_groups add column if not exists plan jsonb;
alter table public.travel_groups add column if not exists plan_state jsonb not null default '{}';
alter table public.travel_groups add column if not exists plan_by text;
alter table public.travel_groups add column if not exists plan_at timestamptz;
alter table public.travel_groups enable row level security;

-- Two-way, anonymous queue reports. No user id stored: only a hash of a random per-device id, for rate limiting. Kept 2 days.
create table if not exists public.travel_queue2 (
  id bigserial primary key,
  crossing text not null,
  dir text not null check (dir in ('go','back')),
  status text not null check (status in ('clear','slow','jam','closed')),
  device text,
  created_at timestamptz not null default now());
create index if not exists travel_queue2_cx on public.travel_queue2(crossing, dir, created_at desc);
create index if not exists travel_queue2_dev on public.travel_queue2(device, created_at desc);
alter table public.travel_queue2 enable row level security;
-- No policies: all access goes through travel_api_group (security definer).

-- ---------- helpers ----------
create or replace function public.travel_group_name(p uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(raw_user_meta_data->>'full_name',''), nullif(raw_user_meta_data->>'name',''), split_part(email,'@',1)) from auth.users where id = p $$;
revoke all on function public.travel_group_name(uuid) from public, anon, authenticated;

-- Keep only safe fields of an AI plan, cap sizes.
create or replace function public.travel_group_clean_plan(p jsonb) returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'title', left(coalesce(p->>'title',''), 120),
    'tips', coalesce((select jsonb_agg(left(t #>> '{}', 300)) from (select t from jsonb_array_elements(case when jsonb_typeof(p->'tips')='array' then p->'tips' else '[]'::jsonb end) t limit 15) x), '[]'),
    'days', coalesce((select jsonb_agg(jsonb_build_object(
        'day', coalesce(d->>'day', (di)::text),
        'title', left(coalesce(d->>'title',''), 120),
        'items', coalesce((select jsonb_agg(jsonb_build_object(
            'time', left(coalesce(i->>'time',''), 20), 'title', left(coalesce(i->>'title',''), 160),
            'note', left(coalesce(i->>'note',''), 400), 'place_id', left(coalesce(i->>'place_id',''), 60)) order by ii)
          from jsonb_array_elements(case when jsonb_typeof(d->'items')='array' then d->'items' else '[]'::jsonb end) with ordinality as it(i, ii) where ii <= 20), '[]')) order by di)
      from jsonb_array_elements(case when jsonb_typeof(p->'days')='array' then p->'days' else '[]'::jsonb end) with ordinality as dt(d, di) where di <= 14), '[]')) $$;

-- ---------- API ----------
create or replace function public.travel_api_group(p_path text, p_body jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); nm text; r jsonb; n int; k text; g travel_groups; pass boolean;
  v_status text; v_dir text; v_cx text; v_dev text; v_hours numeric; v_key text; idx int;
  ok constant jsonb := '{"ok":true}';
begin
  if uid is not null then nm := travel_group_name(uid); end if;

  -- ---------- border queues (public read, anonymous report) ----------
  if p_path = 'queue' then
    -- Legacy shape for the Thailand app's #cross view: 'go' reports (old table + new), 3 h, closed counts as jam.
    select coalesce(jsonb_object_agg(crossing, jsonb_build_object('status',
        case when wj >= ws and wj >= wc then 'jam' when ws >= wc then 'slow' else 'clear' end, 'reports', cnt, 'minutes_ago', mins)), '{}') into r from (
      select crossing, count(*) cnt, round(extract(epoch from now() - max(created_at)) / 60)::int mins,
        sum(case when status in ('jam','closed') then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) wj,
        sum(case when status='slow' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) ws,
        sum(case when status='clear' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) wc
      from (select crossing, status, created_at from travel_queue where created_at > now() - interval '3 hours'
            union all select crossing, status, created_at from travel_queue2 where dir = 'go' and created_at > now() - interval '3 hours') q
      group by crossing) x;
    return jsonb_build_object('status', 200, 'body', r);

  elsif p_path = 'queue/v2' then
    -- Status = weighted vote over the last 3 h (newer reports weigh more). 'last' = up to 5 newest reports in 6 h.
    select coalesce(jsonb_object_agg(crossing, dirs), '{}') into r from (
      select crossing, jsonb_object_agg(dir, jsonb_build_object(
          'status', case when wx >= greatest(wj, ws, wc) and wx > 0 then 'closed' when wj >= ws and wj >= wc then 'jam' when ws >= wc then 'slow' else 'clear' end,
          'reports', cnt, 'minutes_ago', mins,
          'last', (select coalesce(jsonb_agg(jsonb_build_object('status', l.status, 'minutes_ago', round(extract(epoch from now() - l.created_at)/60)::int) order by l.created_at desc), '[]')
                   from (select status, created_at from (
                           select q2.status, q2.created_at from travel_queue2 q2 where q2.crossing = a.crossing and q2.dir = a.dir and q2.created_at > now() - interval '6 hours'
                           union all select q1.status, q1.created_at from travel_queue q1 where a.dir = 'go' and q1.crossing = a.crossing and q1.created_at > now() - interval '6 hours') u
                         order by created_at desc limit 5) l))) dirs
      from (
        select crossing, dir, count(*) cnt, round(extract(epoch from now() - max(created_at)) / 60)::int mins,
          sum(case when status='closed' and created_at > now() - interval '3 hours' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) wx,
          sum(case when status='jam'    and created_at > now() - interval '3 hours' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) wj,
          sum(case when status='slow'   and created_at > now() - interval '3 hours' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) ws,
          sum(case when status='clear'  and created_at > now() - interval '3 hours' then 1/(1+extract(epoch from now()-created_at)/1800) else 0 end) wc
        from (select crossing, 'go'::text dir, status, created_at from travel_queue where created_at > now() - interval '6 hours'
              union all select crossing, dir, status, created_at from travel_queue2 where created_at > now() - interval '6 hours') q
        group by crossing, dir) a
      group by crossing) b;
    return jsonb_build_object('status', 200, 'body', r);

  elsif p_path = 'queue/report' then
    v_status := lower(coalesce(p_body->>'status',''));
    v_status := case v_status when 'lancar' then 'clear' when 'sederhana' then 'slow' when 'perlahan' then 'slow' when 'sesak' then 'jam' when 'tutup' then 'closed' else v_status end;
    v_dir := coalesce(nullif(lower(p_body->>'dir'),''), 'go');
    v_cx := left(regexp_replace(coalesce(p_body->>'crossing',''), '[^a-z0-9_]', '', 'g'), 20);
    if v_status not in ('clear','slow','jam','closed') or v_dir not in ('go','back') or v_cx = '' then
      return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    -- Device key: logged-in user id or the app's random device id, hashed. Never stored raw.
    v_dev := md5('nbnq:' || coalesce(uid::text, nullif(left(p_body->>'device',64),''), 'anon'));
    if v_dev = md5('nbnq:anon') then return jsonb_build_object('status',400,'body',jsonb_build_object('error','no_device')); end if;
    if exists (select 1 from travel_queue2 where device = v_dev and crossing = v_cx and dir = v_dir and created_at > now() - interval '10 minutes') then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','wait_10_min')); end if;
    if (select count(*) from travel_queue2 where device = v_dev and created_at > now() - interval '1 day') >= 20 then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','daily_limit')); end if;
    -- Global flood guard per crossing+direction.
    if (select count(*) from travel_queue2 where crossing = v_cx and dir = v_dir and created_at > now() - interval '1 minute') >= 30 then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','busy')); end if;
    insert into travel_queue2(crossing, dir, status, device) values (v_cx, v_dir, v_status, v_dev);
    -- Retention: queue reports kept 2 days (PDPA note in the app).
    delete from travel_queue2 where created_at < now() - interval '2 days';
    delete from travel_queue where created_at < now() - interval '2 days';
    return jsonb_build_object('status',200,'body',ok);
  end if;

  -- ---------- groups: login required ----------
  if p_path not like 'group/%' then return jsonb_build_object('status',404,'body',jsonb_build_object('error','unknown_path')); end if;
  if uid is null then return jsonb_build_object('status', 401, 'body', jsonb_build_object('error','login_required')); end if;
  select coalesce((select pass_until > now() from travel_profiles where user_id = uid), false) into pass;

  if p_path = 'group/create' then
    if not pass then return jsonb_build_object('status',402,'body',jsonb_build_object('error','pass_required','reason','convoy')); end if;
    if (select count(*) from travel_groups where owner = uid and created_at > now() - interval '1 day') >= 10 then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','too_many_groups')); end if;
    loop
      k := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
      exit when not exists (select 1 from travel_groups where code = k);
    end loop;
    insert into travel_groups(code, name, owner, members, country)
      values (k, coalesce(nullif(left(trim(p_body->>'name'),60),''),'Trip'), uid, array[uid], nullif(upper(left(p_body->>'country',2)),''));
    return jsonb_build_object('status',200,'body',jsonb_build_object('code',k,'name',coalesce(nullif(left(trim(p_body->>'name'),60),''),'Trip')));

  elsif p_path = 'group/mine' then
    select coalesce(jsonb_agg(jsonb_build_object('code',code,'name',name,'country',country,'owner',owner = uid,'members',cardinality(members),'has_plan',plan is not null) order by created_at desc), '[]')
      into r from travel_groups where uid = any(members) and created_at > now() - interval '120 days';
    return jsonb_build_object('status',200,'body',r);
  end if;

  select * into g from travel_groups where code = upper(left(trim(coalesce(p_body->>'code','')),10));
  if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;

  if p_path = 'group/join' then
    if not uid = any(g.members) and cardinality(g.members) >= 40 then return jsonb_build_object('status',409,'body',jsonb_build_object('error','group_full')); end if;
    update travel_groups set members = case when uid = any(members) then members else members || uid end where code = g.code;
    return jsonb_build_object('status',200,'body',jsonb_build_object('code',g.code,'name',g.name));
  end if;
  -- Non-members get the same answer as a wrong code.
  if not uid = any(g.members) then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;

  if p_path = 'group/leave' then
    update travel_groups set members = array_remove(members, uid), locs = locs - uid::text where code = g.code;
    return jsonb_build_object('status',200,'body',ok);

  elsif p_path = 'group/loc' then
    if (p_body->>'lat') is null or (p_body->>'lng') is null then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    v_hours := least(24, greatest(0.25, coalesce((p_body->>'hours')::numeric, 2)));
    -- Keep the original expiry while live sharing updates; a fresh opt-in (p_body.start=true) resets it.
    update travel_groups set locs = locs || jsonb_build_object(uid::text, jsonb_build_object(
        'lat', round((p_body->>'lat')::numeric, 5), 'lng', round((p_body->>'lng')::numeric, 5), 't', now(),
        'until', case when coalesce((p_body->>'start')::boolean,false) or (locs->uid::text->>'until') is null or (locs->uid::text->>'until')::timestamptz < now()
                      then now() + make_interval(secs => (v_hours * 3600)::int)
                      else least((locs->uid::text->>'until')::timestamptz, now() + interval '24 hours') end))
      where code = g.code;
  elsif p_path = 'group/loc/stop' then
    update travel_groups set locs = locs - uid::text where code = g.code;

  elsif p_path = 'group/msg' then
    if coalesce(trim(p_body->>'text'),'') = '' then return jsonb_build_object('status',400,'body','{}'::jsonb); end if;
    update travel_groups set msgs = (case when jsonb_array_length(msgs) >= 200 then msgs - 0 else msgs end) || jsonb_build_array(jsonb_build_object('by',nm,'uid',uid,'text',left(p_body->>'text',500),'t',(extract(epoch from now())*1000)::bigint)) where code = g.code;

  elsif p_path = 'group/spend' then
    if coalesce((p_body->>'amount')::numeric, 0) <= 0 or (p_body->>'amount')::numeric > 100000 then return jsonb_build_object('status',400,'body','{}'::jsonb); end if;
    if jsonb_array_length(g.budget) >= 300 then return jsonb_build_object('status',409,'body',jsonb_build_object('error','too_many')); end if;
    update travel_groups set budget = budget || jsonb_build_array(jsonb_build_object('by',nm,'uid',uid,'what',left(p_body->>'what',60),'amount',round((p_body->>'amount')::numeric,2),
      'cur', left(coalesce(nullif(p_body->>'cur',''),'RM'),4), 't',(extract(epoch from now())*1000)::bigint)) where code = g.code;
  elsif p_path = 'group/spend/del' then
    idx := (p_body->>'idx')::int;
    if idx is null or idx < 0 or idx >= jsonb_array_length(g.budget) then return jsonb_build_object('status',400,'body','{}'::jsonb); end if;
    if not (g.owner = uid or (g.budget->idx->>'uid') = uid::text) then return jsonb_build_object('status',403,'body',jsonb_build_object('error','not_yours')); end if;
    update travel_groups set budget = budget - idx where code = g.code;

  elsif p_path = 'group/plan/set' then
    if g.owner <> uid then return jsonb_build_object('status',403,'body',jsonb_build_object('error','owner_only')); end if;
    if jsonb_typeof(p_body->'plan') <> 'object' or length((p_body->'plan')::text) > 60000 then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_plan')); end if;
    update travel_groups set plan = travel_group_clean_plan(p_body->'plan'), plan_state = '{}', plan_by = nm, plan_at = now() where code = g.code;
  elsif p_path = 'group/plan/clear' then
    if g.owner <> uid then return jsonb_build_object('status',403,'body',jsonb_build_object('error','owner_only')); end if;
    update travel_groups set plan = null, plan_state = '{}', plan_by = null, plan_at = null where code = g.code;
  elsif p_path in ('group/plan/tick','group/plan/note') then
    v_key := coalesce(p_body->>'key','');
    if g.plan is null or v_key !~ '^\d{1,2}-\d{1,2}$' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    if p_path = 'group/plan/tick' then
      update travel_groups set plan_state = jsonb_set(plan_state, array[v_key],
          coalesce(plan_state->v_key, '{}'::jsonb) || jsonb_build_object('done', coalesce((p_body->>'done')::boolean, true), 'by', nm), true) where code = g.code;
    else
      if coalesce(trim(p_body->>'text'),'') = '' then return jsonb_build_object('status',400,'body','{}'::jsonb); end if;
      if jsonb_array_length(coalesce(g.plan_state->v_key->'notes','[]')) >= 30 then return jsonb_build_object('status',409,'body',jsonb_build_object('error','too_many')); end if;
      update travel_groups set plan_state = jsonb_set(plan_state, array[v_key],
          coalesce(plan_state->v_key, '{}'::jsonb) || jsonb_build_object('notes', coalesce(plan_state->v_key->'notes','[]'::jsonb)
            || jsonb_build_array(jsonb_build_object('by',nm,'text',left(trim(p_body->>'text'),300),'t',(extract(epoch from now())*1000)::bigint))), true) where code = g.code;
    end if;

  elsif p_path = 'group/get' then
    -- Expired locations are dropped from storage, not just hidden.
    update travel_groups set locs = coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(locs) e
        where coalesce((e.value->>'until')::timestamptz, (e.value->>'t')::timestamptz + interval '2 hours') > now()), '{}') where code = g.code returning * into g;
    return jsonb_build_object('status',200,'body',jsonb_build_object('code',g.code,'name',g.name,'country',g.country,
      'owner', g.owner = uid, 'me', uid,
      'members', (select jsonb_agg(jsonb_build_object('id',m,'name',travel_group_name(m),'owner',m = g.owner)) from unnest(g.members) m),
      'locs', coalesce((select jsonb_agg(jsonb_build_object('id',e.key,'name',travel_group_name(e.key::uuid),'lat',(e.value->>'lat')::float8,'lng',(e.value->>'lng')::float8,
          'minutes_ago', round(extract(epoch from now() - (e.value->>'t')::timestamptz)/60),
          'until', e.value->>'until', 'mine', e.key = uid::text)) from jsonb_each(g.locs) e), '[]'),
      'msgs', (select coalesce(jsonb_agg(x), '[]') from (select x from jsonb_array_elements(g.msgs) x offset greatest(0, jsonb_array_length(g.msgs) - 100)) y),
      'budget', g.budget,
      'plan', g.plan, 'plan_state', g.plan_state, 'plan_by', g.plan_by, 'plan_at', g.plan_at));
  else
    return jsonb_build_object('status',404,'body',jsonb_build_object('error','unknown_path'));
  end if;
  return jsonb_build_object('status',200,'body',ok);
end $$;
revoke all on function public.travel_api_group(text, jsonb) from public;
grant execute on function public.travel_api_group(text, jsonb) to anon, authenticated;
revoke all on function public.travel_group_clean_plan(jsonb) from public, anon, authenticated;

-- ===== travel_extras.sql
-- NBN Travel extras (TH / ID / MY): invite-a-friend points.
-- Entry point: public.travel_api_extras(p_path, p_body) returns {"status": int, "body": json}.
-- Paths (static.js routes /api/extras/* here):
--   extras/invite/claim  {code, country}  -> the logged-in NEW user (account < 2 days old) names who invited them; once only.
--   extras/invite/stats                   -> {code, joined, points} for the logged-in user.
-- Invite code = first 6 chars of the user id, upper case (same as static.js me()).
-- Reward: inviter gets 10 points (travel_points kind 'invite'), max 5 rewarded friends per inviter per day (KL time).
-- Needs travel_api.sql (travel_points) run first. Safe to run more than once.

create table if not exists public.travel_invites (
  friend uuid primary key references auth.users(id) on delete cascade,
  inviter uuid not null references auth.users(id) on delete cascade,
  code text not null, country text, rewarded boolean not null default false,
  created_at timestamptz not null default now());
create index if not exists travel_invites_inviter on public.travel_invites(inviter, created_at desc);
alter table public.travel_invites enable row level security;
-- No policies: all access goes through travel_api_extras (security definer).

create or replace function public.travel_api_extras(p_path text, p_body jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_code text; v_inviter uuid; v_n int; v_today int; v_ctry text; v_new boolean;
begin
  if uid is null then return jsonb_build_object('status',401,'body',jsonb_build_object('error','login')); end if;

  if p_path = 'extras/invite/claim' then
    v_code := upper(left(regexp_replace(coalesce(p_body->>'code',''), '[^A-Za-z0-9]', '', 'g'), 6));
    v_ctry := case when p_body->>'country' in ('TH','ID','MY') then p_body->>'country' else null end;
    if length(v_code) <> 6 then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_code')); end if;
    if exists (select 1 from travel_invites where friend = uid) then return jsonb_build_object('status',409,'body',jsonb_build_object('error','already')); end if;
    select created_at > now() - interval '2 days' into v_new from auth.users where id = uid;
    if not coalesce(v_new,false) then return jsonb_build_object('status',403,'body',jsonb_build_object('error','not_new')); end if;
    select count(*), (array_agg(id))[1] into v_n, v_inviter from auth.users where upper(left(id::text,6)) = v_code;
    if v_n <> 1 then return jsonb_build_object('status',404,'body',jsonb_build_object('error','unknown_code')); end if;
    if v_inviter = uid then return jsonb_build_object('status',400,'body',jsonb_build_object('error','self')); end if;
    select count(*) into v_today from travel_invites where inviter = v_inviter and rewarded
      and created_at >= date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur') at time zone 'Asia/Kuala_Lumpur';
    insert into travel_invites(friend, inviter, code, country, rewarded) values (uid, v_inviter, v_code, v_ctry, v_today < 5);
    if v_today < 5 then insert into travel_points(user_id, kind, pts, town) values (v_inviter, 'invite', 10, null); end if;
    return jsonb_build_object('status',200,'body',jsonb_build_object('ok', true, 'rewarded', v_today < 5));
  end if;

  if p_path = 'extras/invite/stats' then
    return jsonb_build_object('status',200,'body',jsonb_build_object(
      'code', upper(left(uid::text,6)),
      'joined', (select count(*) from travel_invites where inviter = uid),
      'points', (select coalesce(sum(pts),0) from travel_points where user_id = uid and kind = 'invite')));
  end if;

  return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found'));
end $$;
revoke all on function public.travel_api_extras(text, jsonb) from public;
grant execute on function public.travel_api_extras(text, jsonb) to anon, authenticated;

-- ===== travel_social.sql
-- NBN Travel: trip stories, likes, comments, reports, follows and public profiles (TH / ID / MY).
-- One entry point: public.travel_api_social(p_path, p_body) returns {"status": int, "body": json}.
-- Paths: stories/feed, stories/get, stories/create, stories/like, stories/comment, stories/comment-delete,
--        stories/report, stories/delete, follow/add, follow/remove, follow/list,
--        profile/get, profile/me, profile/update, profile/delete-data
-- Photos live in Storage bucket 'travel-stories' (public read, logged-in users write only into their own <uid>/ folder,
-- JPEG only, 2 MB max). The client uploads first, then sends the paths here. Storage files are removed by the client
-- (Supabase does not allow SQL deletes on storage.objects), using the paths returned by stories/delete and profile/delete-data.
-- Needs travel_api.sql (travel_points, travel_places, travel_level) to be run first. Safe to run more than once.

-- ---------- tables ----------
create table if not exists public.travel_social_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text, bio text, updated_at timestamptz not null default now());
create table if not exists public.travel_stories (
  id text primary key default 's_' || substr(md5(random()::text || clock_timestamp()::text), 1, 12),
  user_id uuid not null references auth.users(id) on delete cascade,
  country text not null check (country in ('TH','ID','MY')),
  town text, title text not null, body text not null default '',
  tags text[] not null default '{}', photos text[] not null default '{}',
  likes int not null default 0, comments int not null default 0,
  reports uuid[] not null default '{}', hidden boolean not null default false,
  mod_status text not null default 'pending', mod_reason text,
  created_at timestamptz not null default now());
create index if not exists travel_stories_feed on public.travel_stories(country, created_at desc) where not hidden;
create index if not exists travel_stories_town on public.travel_stories(country, town, created_at desc) where not hidden;
create index if not exists travel_stories_user on public.travel_stories(user_id, created_at desc);
create table if not exists public.travel_story_likes (
  story_id text not null references public.travel_stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (story_id, user_id));
create index if not exists travel_story_likes_user on public.travel_story_likes(user_id);
create table if not exists public.travel_story_comments (
  id text primary key default 'sc_' || substr(md5(random()::text || clock_timestamp()::text), 1, 12),
  story_id text not null references public.travel_stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null, reports uuid[] not null default '{}', hidden boolean not null default false,
  created_at timestamptz not null default now());
create index if not exists travel_story_comments_story on public.travel_story_comments(story_id, created_at);
create index if not exists travel_story_comments_user on public.travel_story_comments(user_id, created_at desc);
create table if not exists public.travel_follows (
  follower uuid not null references auth.users(id) on delete cascade,
  followee uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (follower, followee), check (follower <> followee));
create index if not exists travel_follows_followee on public.travel_follows(followee);

do $$ declare t text; begin
  foreach t in array array['travel_social_profiles','travel_stories','travel_story_likes','travel_story_comments','travel_follows'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop; end $$;
-- No table policies: all access goes through travel_api_social (security definer). travel-ai (service role) updates mod_status.

-- ---------- storage bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('travel-stories', 'travel-stories', true, 2097152, array['image/jpeg'])
  on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg'];
-- Public bucket = anyone can view a photo by its URL. Listing/upload/delete only inside your own <uid>/ folder.
drop policy if exists "travel-stories own list" on storage.objects;
create policy "travel-stories own list" on storage.objects for select to authenticated
  using (bucket_id = 'travel-stories' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "travel-stories own upload" on storage.objects;
create policy "travel-stories own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'travel-stories' and (storage.foldername(name))[1] = auth.uid()::text and lower(storage.extension(name)) = 'jpg');
drop policy if exists "travel-stories own delete" on storage.objects;
create policy "travel-stories own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'travel-stories' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- helpers ----------
-- Public name: chosen display name, else the login's name, else "Pengembara XXXX". Never the email.
create or replace function public.travel_social_name(p uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select nullif(trim(display_name),'') from travel_social_profiles where user_id = p),
    (select coalesce(nullif(trim(raw_user_meta_data->>'full_name'),''), nullif(trim(raw_user_meta_data->>'name'),'')) from auth.users where id = p),
    'Pengembara ' || upper(substr(p::text, 1, 4))) $$;

create or replace function public.travel_social_pts(p uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(pts),0)::int from travel_points where user_id = p $$;

create or replace function public.travel_social_sj(s public.travel_stories, v uuid, full_text boolean default false) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', s.id, 'country', s.country, 'town', s.town, 'title', s.title,
    'text', case when full_text then s.body else left(s.body, 280) end, 'long', length(s.body) > 280 and not full_text,
    'tags', to_jsonb(s.tags), 'photos', to_jsonb(s.photos), 'by', s.user_id, 'by_name', travel_social_name(s.user_id),
    'by_level', travel_level(travel_social_pts(s.user_id)), 'likes', s.likes, 'comments', s.comments,
    'liked', v is not null and exists (select 1 from travel_story_likes l where l.story_id = s.id and l.user_id = v),
    'mine', v is not null and s.user_id = v, 'reported', v is not null and v = any(s.reports),
    'hidden', s.hidden, 't', (extract(epoch from s.created_at) * 1000)::bigint) $$;

-- ---------- API ----------
create or replace function public.travel_api_social(p_path text, p_body jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); r jsonb; n int; k text; s travel_stories; u uuid; v_hidden boolean;
  v_country text; v_town text; v_tag text; v_sort text; v_off int; v_title text; v_text text; v_tags text[]; v_photos text[];
  bad text[] := array['scam link','judi','bet now','porn','bodoh','babi kau'];
  okj constant jsonb := '{"ok":true}';
  uuid_re constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
begin
  p_body := coalesce(p_body, '{}'::jsonb);
  v_country := upper(coalesce(p_body->>'country','TH')); if v_country not in ('TH','ID','MY') then v_country := 'TH'; end if;
  v_off := case when coalesce(p_body->>'offset','') ~ '^\d{1,4}$' then least((p_body->>'offset')::int, 1000) else 0 end;

  -- ---------- public reads ----------
  if p_path = 'stories/feed' then
    v_town := nullif(left(trim(coalesce(p_body->>'town','')), 40), ''); v_tag := nullif(p_body->>'tag','');
    v_sort := case when p_body->>'sort' = 'top' then 'top' else 'new' end;
    if p_body->>'tab' = 'following' and uid is null then
      return jsonb_build_object('status',401,'body',jsonb_build_object('error','login_required')); end if;
    select coalesce(jsonb_agg(travel_social_sj(x.st, uid) order by x.ord), '[]') into r from (
      select st, row_number() over (order by case when v_sort = 'top' then st.likes end desc nulls last, st.created_at desc) ord
      from travel_stories st
      where not st.hidden and st.country = v_country
        and (v_town is null or lower(st.town) = lower(v_town))
        and (v_tag is null or v_tag = any(st.tags))
        and (v_sort = 'new' or st.created_at > now() - interval '180 days')
        and (p_body->>'tab' is distinct from 'following' or st.user_id in (select followee from travel_follows where follower = uid))
      order by ord offset v_off limit 20) x;
    return jsonb_build_object('status',200,'body',jsonb_build_object('stories', r, 'next', case when jsonb_array_length(r) = 20 then v_off + 20 end));

  elsif p_path = 'stories/get' then
    select * into s from travel_stories where id = p_body->>'id';
    if not found or (s.hidden and s.user_id is distinct from uid) then
      return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    return jsonb_build_object('status',200,'body', travel_social_sj(s, uid, true) || jsonb_build_object('comment_list',
      coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'text',c.body,'by',c.user_id,'by_name',travel_social_name(c.user_id),
        'mine', uid is not null and c.user_id = uid, 't',(extract(epoch from c.created_at)*1000)::bigint) order by c.created_at)
        from travel_story_comments c where c.story_id = s.id and not c.hidden), '[]')));

  elsif p_path = 'profile/get' then
    if coalesce(p_body->>'u','') !~ uuid_re then
      if uid is null then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
      u := uid;
    else u := (p_body->>'u')::uuid; end if;
    if not exists (select 1 from auth.users where id = u) then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    n := travel_social_pts(u);
    return jsonb_build_object('status',200,'body',jsonb_build_object(
      'id', u, 'name', travel_social_name(u), 'bio', coalesce((select bio from travel_social_profiles where user_id = u), ''),
      'points', n, 'level', travel_level(n),
      'badges', (select coalesce(jsonb_agg(b), '[]') from (
          select jsonb_build_object('id','pemburu_' || lower(travel_level(n)),'ms','Pemburu Halal ' || travel_level(n),'en','Halal Hunter ' || travel_level(n)) b where travel_level(n) is not null
          union all select jsonb_build_object('id','explorer','ms','Penjelajah','en','Explorer') where exists (select 1 from travel_places where added_by = u and not hidden)
          union all select jsonb_build_object('id','storyteller','ms','Pencerita','en','Storyteller') where (select count(*) from travel_stories where user_id = u and not hidden) >= 3
        ) bb),
      'places_added', (select count(*) from travel_places where added_by = u and not hidden),
      'stories_count', (select count(*) from travel_stories where user_id = u and not hidden),
      'followers', (select count(*) from travel_follows where followee = u),
      'following', (select count(*) from travel_follows where follower = u),
      'is_me', uid is not null and uid = u,
      'is_following', uid is not null and exists (select 1 from travel_follows where follower = uid and followee = u),
      'stories', coalesce((select jsonb_agg(travel_social_sj(st, uid) order by st.created_at desc) from travel_stories st
          where st.id in (select id from travel_stories where user_id = u and (not hidden or u = uid) order by created_at desc offset v_off limit 20)), '[]')));

  elsif p_path = 'follow/list' then
    if coalesce(p_body->>'u','') !~ uuid_re then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    u := (p_body->>'u')::uuid;
    if p_body->>'which' = 'following' then
      select coalesce(jsonb_agg(jsonb_build_object('id',f.followee,'name',travel_social_name(f.followee)) order by f.created_at desc), '[]') into r
        from (select * from travel_follows where follower = u order by created_at desc limit 200) f;
    else
      select coalesce(jsonb_agg(jsonb_build_object('id',f.follower,'name',travel_social_name(f.follower)) order by f.created_at desc), '[]') into r
        from (select * from travel_follows where followee = u order by created_at desc limit 200) f;
    end if;
    return jsonb_build_object('status',200,'body',r);
  end if;

  -- ---------- everything below needs login ----------
  if uid is null then return jsonb_build_object('status',401,'body',jsonb_build_object('error','login_required')); end if;

  if p_path = 'stories/create' then
    v_title := left(trim(coalesce(p_body->>'title','')), 100);
    v_text := left(trim(coalesce(p_body->>'text','')), 4500);
    v_town := nullif(left(trim(coalesce(p_body->>'town','')), 40), '');
    if v_title = '' or length(v_text) < 20 then return jsonb_build_object('status',400,'body',jsonb_build_object('error','title_text_required')); end if;
    if array_length(regexp_split_to_array(v_text, '\s+'), 1) > 650 then return jsonb_build_object('status',400,'body',jsonb_build_object('error','too_long')); end if;
    if exists (select 1 from unnest(bad) b where position(b in lower(v_title || ' ' || v_text)) > 0) then
      return jsonb_build_object('status',422,'body',jsonb_build_object('error','moderation')); end if;
    if (select count(*) from travel_stories where user_id = uid and created_at > now() - interval '1 day') >= 5 then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','daily_stories')); end if;
    select coalesce(array_agg(distinct t), '{}') into v_tags from jsonb_array_elements_text(case when jsonb_typeof(p_body->'tags') = 'array' then p_body->'tags' else '[]' end) t
      where t in ('food','family','budget','border','beach');
    select coalesce(array_agg(p order by o), '{}') into v_photos from (
      select p, o from jsonb_array_elements_text(case when jsonb_typeof(p_body->'photos') = 'array' then p_body->'photos' else '[]' end) with ordinality x(p, o)
      where p ~ ('^' || uid::text || '/[A-Za-z0-9_-]{1,60}\.jpg$') limit 3) y;
    insert into travel_stories(user_id, country, town, title, body, tags, photos)
      values (uid, v_country, v_town, v_title, v_text, v_tags, v_photos) returning id into k;
    return jsonb_build_object('status',200,'body',jsonb_build_object('id',k));

  elsif p_path = 'stories/like' then
    select * into s from travel_stories where id = p_body->>'id' and not hidden;
    if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    if exists (select 1 from travel_story_likes where story_id = s.id and user_id = uid) then
      delete from travel_story_likes where story_id = s.id and user_id = uid;
      update travel_stories set likes = greatest(0, likes - 1) where id = s.id returning likes into n;
      return jsonb_build_object('status',200,'body',jsonb_build_object('liked',false,'likes',n));
    end if;
    insert into travel_story_likes(story_id, user_id) values (s.id, uid) on conflict do nothing;
    update travel_stories set likes = likes + 1 where id = s.id returning likes into n;
    return jsonb_build_object('status',200,'body',jsonb_build_object('liked',true,'likes',n));

  elsif p_path = 'stories/comment' then
    v_text := left(trim(coalesce(p_body->>'text','')), 300);
    if v_text = '' or not exists (select 1 from travel_stories where id = p_body->>'id' and not hidden) then
      return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    if exists (select 1 from unnest(bad) b where position(b in lower(v_text)) > 0) then
      return jsonb_build_object('status',422,'body',jsonb_build_object('error','moderation')); end if;
    if (select count(*) from travel_story_comments where user_id = uid and created_at > now() - interval '1 day') >= 40 then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','daily_comments')); end if;
    insert into travel_story_comments(story_id, user_id, body) values (p_body->>'id', uid, v_text) returning id into k;
    update travel_stories set comments = comments + 1 where id = p_body->>'id';
    return jsonb_build_object('status',200,'body',jsonb_build_object('id',k));

  elsif p_path = 'stories/comment-delete' then
    delete from travel_story_comments where id = p_body->>'comment_id' and user_id = uid returning story_id, hidden into k, v_hidden;
    if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    if not coalesce(v_hidden, false) then update travel_stories set comments = greatest(0, comments - 1) where id = k; end if;
    return jsonb_build_object('status',200,'body',okj);

  elsif p_path = 'stories/report' then
    if coalesce(p_body->>'comment_id','') <> '' then
      update travel_story_comments set reports = reports || uid where id = p_body->>'comment_id' and user_id <> uid and not uid = any(reports);
      update travel_story_comments set hidden = true where id = p_body->>'comment_id' and not hidden and cardinality(reports) >= 3 returning story_id into k;
      if k is not null then update travel_stories set comments = greatest(0, comments - 1) where id = k; end if;
    else
      update travel_stories set reports = reports || uid where id = p_body->>'id' and user_id <> uid and not uid = any(reports);
      update travel_stories set hidden = true where id = p_body->>'id' and cardinality(reports) >= 3;
    end if;
    return jsonb_build_object('status',200,'body',okj);

  elsif p_path = 'stories/delete' then
    delete from travel_stories where id = p_body->>'id' and user_id = uid returning photos into v_photos;
    if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    return jsonb_build_object('status',200,'body',jsonb_build_object('ok',true,'photos',to_jsonb(v_photos)));

  elsif p_path in ('follow/add','follow/remove') then
    if coalesce(p_body->>'u','') !~ uuid_re then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    u := (p_body->>'u')::uuid;
    if u = uid then return jsonb_build_object('status',400,'body',jsonb_build_object('error','not_allowed')); end if;
    if p_path = 'follow/add' then
      if not exists (select 1 from auth.users where id = u) then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
      if (select count(*) from travel_follows where follower = uid) >= 1000 then return jsonb_build_object('status',429,'body',jsonb_build_object('error','too_many')); end if;
      insert into travel_follows(follower, followee) values (uid, u) on conflict do nothing;
    else
      delete from travel_follows where follower = uid and followee = u;
    end if;
    return jsonb_build_object('status',200,'body',jsonb_build_object('following', p_path = 'follow/add',
      'followers', (select count(*) from travel_follows where followee = u)));

  elsif p_path = 'profile/me' then
    return jsonb_build_object('status',200,'body',jsonb_build_object('id', uid, 'name', travel_social_name(uid),
      'display_name', coalesce((select display_name from travel_social_profiles where user_id = uid), ''),
      'bio', coalesce((select bio from travel_social_profiles where user_id = uid), '')));

  elsif p_path = 'profile/update' then
    v_title := left(regexp_replace(trim(coalesce(p_body->>'display_name','')), '\s+', ' ', 'g'), 40);
    v_text := left(trim(coalesce(p_body->>'bio','')), 100);
    if v_title <> '' and (length(v_title) < 2 or v_title ~ '@' or v_title ~ '\d{6,}') then
      return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_name')); end if;
    if v_text ~ '\d{8,}' or v_text ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' then
      return jsonb_build_object('status',400,'body',jsonb_build_object('error','no_contacts')); end if;
    if exists (select 1 from unnest(bad) b where position(b in lower(v_title || ' ' || v_text)) > 0) then
      return jsonb_build_object('status',422,'body',jsonb_build_object('error','moderation')); end if;
    insert into travel_social_profiles(user_id, display_name, bio, updated_at) values (uid, nullif(v_title,''), nullif(v_text,''), now())
      on conflict (user_id) do update set display_name = excluded.display_name, bio = excluded.bio, updated_at = now();
    return jsonb_build_object('status',200,'body',jsonb_build_object('ok',true,'name',travel_social_name(uid)));

  elsif p_path = 'profile/delete-data' then
    -- Removes everything this module stores about the user. Points, places and forum posts belong to travel_api and stay.
    select coalesce(array_agg(p), '{}') into v_photos from travel_stories st, unnest(st.photos) p where st.user_id = uid;
    update travel_stories t set likes = greatest(0, t.likes - 1) from travel_story_likes l where l.story_id = t.id and l.user_id = uid;
    delete from travel_story_likes where user_id = uid;
    update travel_stories t set comments = greatest(0, t.comments - c.n)
      from (select story_id, count(*) n from travel_story_comments where user_id = uid and not hidden group by story_id) c where c.story_id = t.id;
    delete from travel_story_comments where user_id = uid;
    delete from travel_stories where user_id = uid;
    delete from travel_follows where follower = uid or followee = uid;
    delete from travel_social_profiles where user_id = uid;
    update travel_stories set reports = array_remove(reports, uid) where uid = any(reports);
    update travel_story_comments set reports = array_remove(reports, uid) where uid = any(reports);
    return jsonb_build_object('status',200,'body',jsonb_build_object('ok',true,'photos',to_jsonb(v_photos)));
  end if;

  return jsonb_build_object('status',404,'body',jsonb_build_object('error','unknown_path'));
end $$;

revoke all on function public.travel_api_social(text, jsonb) from public;
grant execute on function public.travel_api_social(text, jsonb) to anon, authenticated;
revoke all on function public.travel_social_name(uuid) from public, anon, authenticated;
revoke all on function public.travel_social_pts(uuid) from public, anon, authenticated;
revoke all on function public.travel_social_sj(public.travel_stories, uuid, boolean) from public, anon, authenticated;

-- ===== travel_seasonal.sql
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

-- ===== travel_mail.sql
-- NBN Travel: automatic emails to shops (travel_merchants).
--   * welcome      - right after a shop is added (trigger -> pg_net -> edge function travel-mail)
--   * trial_14     - 14 days before the free 3-month pilot (trial_until, 90 days) ends
--   * trial_3      - 3 days before it ends
-- Daily job (pg_cron, 10:07 Malaysia time) sends due reminders and retries any failed welcome.
-- Each email goes once per shop (travel_mail_log), never to addresses in travel_mail_optout.
-- Sending is done by the edge function travel-mail (Resend, from hello@ngambelini.com).
-- Safe to run more than once. Run AFTER travel_api.sql.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- Language the shop owner chose on the merchant page (th / ms / en / id). Filled by the merchant page (patch).
alter table public.travel_merchants add column if not exists lang text;

create table if not exists public.travel_mail_log (
  id bigserial primary key,
  shop_id text not null,
  owner uuid,
  email text,
  kind text not null check (kind in ('welcome','trial_14','trial_3')),
  lang text,
  status text not null default 'sending' check (status in ('sending','sent','failed','skipped')),
  tries int not null default 1,
  provider_id text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, kind));
create index if not exists travel_mail_log_owner on public.travel_mail_log(owner, kind);

create table if not exists public.travel_mail_optout (
  email text primary key, created_at timestamptz not null default now());

-- Private key shared by the database and the edge function (the function reads it with the service role).
create table if not exists public.travel_mail_config (k text primary key, v text not null);
insert into public.travel_mail_config(k, v)
  values ('key', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (k) do nothing;
insert into public.travel_mail_config(k, v)
  values ('fn_url', 'https://okotkpoagvnrktpsftap.supabase.co/functions/v1/travel-mail')
  on conflict (k) do nothing;

alter table public.travel_mail_log enable row level security;
alter table public.travel_mail_optout enable row level security;
alter table public.travel_mail_config enable row level security;
-- No policies: only the service role / security-definer functions below touch these tables.

-- Is this shop still on its free pilot (not paid Verified, not rejected)?
create or replace function public.travel_mail_on_trial(m public.travel_merchants)
returns boolean language sql stable set search_path = public as $$
  select m.plan = 'trial' and coalesce(m.status,'') <> 'rejected'
     and (m.verified_until is null or m.verified_until < now()) and m.trial_until > now() $$;

-- Shops that need an email now: (shop_id, kind). Used by the daily run.
create or replace function public.travel_mail_due()
returns table (shop_id text, kind text) language sql stable security definer set search_path = public as $$
  with c as (
    select m.id, 'welcome'::text as kind from travel_merchants m
      where m.created_at > now() - interval '3 days'
    union all
    select m.id, 'trial_14' from travel_merchants m
      where travel_mail_on_trial(m) and m.trial_until <= now() + interval '14 days' and m.trial_until > now() + interval '3 days'
    union all
    select m.id, 'trial_3' from travel_merchants m
      where travel_mail_on_trial(m) and m.trial_until <= now() + interval '3 days')
  select c.id, c.kind from c
    left join travel_mail_log l on l.shop_id = c.id and l.kind = c.kind
    where l.id is null
       or (l.status = 'failed' and l.tries < 3)
       or (l.status = 'sending' and l.updated_at < now() - interval '1 hour' and l.tries < 3)
    order by 2 desc, 1 $$;

-- Atomically reserve one email. Returns the shop + owner email, or null if it must not be sent
-- (already sent, opted out, not on trial any more, owner already welcomed for another shop, ...).
create or replace function public.travel_mail_claim(p_shop text, p_kind text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m travel_merchants; v_email text; v_id bigint; v_skip text;
begin
  select * into m from travel_merchants where id = p_shop;
  if not found or p_kind not in ('welcome','trial_14','trial_3') then return null; end if;
  v_email := lower(trim(coalesce(nullif(m.owner_email,''), (select email from auth.users where id = m.owner))));
  if v_email is null or v_email not like '%_@_%._%' then v_skip := 'no_email';
  elsif exists (select 1 from travel_mail_optout where email = v_email) then v_skip := 'opted_out';
  elsif p_kind = 'welcome' and m.created_at < now() - interval '3 days' then v_skip := 'too_old';
  elsif p_kind = 'welcome' and exists (select 1 from travel_mail_log where owner = m.owner and kind = 'welcome'
        and status in ('sent','sending') and shop_id <> m.id) then v_skip := 'owner_already_welcomed';
  elsif p_kind <> 'welcome' and not travel_mail_on_trial(m) then v_skip := 'not_on_trial';
  elsif p_kind = 'trial_14' and not (m.trial_until <= now() + interval '14 days' and m.trial_until > now() + interval '3 days') then v_skip := 'not_due';
  elsif p_kind = 'trial_3' and not (m.trial_until <= now() + interval '3 days') then v_skip := 'not_due';
  end if;
  if v_skip is not null then
    -- 'not_due' is not logged so the email can still go when it becomes due
    if v_skip not in ('not_due') then
      insert into travel_mail_log(shop_id, owner, email, kind, status, error) values (m.id, m.owner, v_email, p_kind, 'skipped', v_skip)
        on conflict (shop_id, kind) do update set status = 'skipped', error = v_skip, updated_at = now()
          where travel_mail_log.status = 'failed';
    end if;
    return null;
  end if;
  insert into travel_mail_log(shop_id, owner, email, kind) values (m.id, m.owner, v_email, p_kind)
    on conflict (shop_id, kind) do update set status = 'sending', tries = travel_mail_log.tries + 1, error = null, updated_at = now(), email = excluded.email
      where (travel_mail_log.status = 'failed' and travel_mail_log.tries < 3)
         or (travel_mail_log.status = 'sending' and travel_mail_log.updated_at < now() - interval '1 hour' and travel_mail_log.tries < 3)
    returning id into v_id;
  if v_id is null then return null; end if;
  return jsonb_build_object('log_id', v_id, 'email', v_email, 'shop', jsonb_build_object(
    'id', m.id, 'name', m.name, 'town', m.town, 'lang', m.lang, 'country', to_jsonb(m)->>'country', 'halal', m.halal, 'category', m.category,
    'created_at', m.created_at, 'trial_until', m.trial_until, 'has_photo', m.photo is not null, 'has_cert', m.cert_photo is not null,
    'has_deal', coalesce(m.hunter_deal,'') <> ''));
end $$;

create or replace function public.travel_mail_done(p_id bigint, p_ok boolean, p_provider text, p_error text, p_lang text)
returns void language sql security definer set search_path = public as $$
  update travel_mail_log set status = case when p_ok then 'sent' else 'failed' end, provider_id = p_provider,
    error = left(p_error, 300), lang = p_lang, updated_at = now() where id = p_id $$;

create or replace function public.travel_mail_stop(p_email text)
returns void language sql security definer set search_path = public as $$
  insert into travel_mail_optout(email) values (lower(trim(p_email))) on conflict (email) do nothing $$;

-- Calls the edge function (async, via pg_net). Never raises: a mail problem must not block a shop sign-up.
create or replace function public.travel_mail_kick(p_action text, p_shop text default null, p_extra jsonb default '{}')
returns bigint language plpgsql security definer set search_path = public, extensions as $$
declare v_key text; v_url text; v_req bigint;
begin
  select v into v_key from travel_mail_config where k = 'key';
  select v into v_url from travel_mail_config where k = 'fn_url';
  select net.http_post(url := v_url,
    body := coalesce(p_extra, '{}'::jsonb) || jsonb_build_object('action', p_action, 'shop_id', p_shop),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-mail-key', v_key),
    timeout_milliseconds := 120000) into v_req;
  return v_req;
exception when others then
  raise warning 'travel_mail_kick failed: %', sqlerrm;
  return null;
end $$;

-- Send a sample email to any address, e.g.  select public.travel_mail_test('kaarti@rjd7.com', 'trial_3', 'th');
create or replace function public.travel_mail_test(p_to text, p_kind text default 'welcome', p_lang text default 'en', p_country text default 'TH')
returns bigint language sql security definer set search_path = public as $$
  select public.travel_mail_kick('test', null, jsonb_build_object('to', p_to, 'kind', p_kind, 'lang', p_lang, 'country', p_country)) $$;

revoke all on function public.travel_mail_on_trial(public.travel_merchants) from public, anon, authenticated;
revoke all on function public.travel_mail_due() from public, anon, authenticated;
revoke all on function public.travel_mail_claim(text, text) from public, anon, authenticated;
revoke all on function public.travel_mail_done(bigint, boolean, text, text, text) from public, anon, authenticated;
revoke all on function public.travel_mail_stop(text) from public, anon, authenticated;
revoke all on function public.travel_mail_kick(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.travel_mail_test(text, text, text, text) from public, anon, authenticated;
grant execute on function public.travel_mail_due() to service_role;
grant execute on function public.travel_mail_claim(text, text) to service_role;
grant execute on function public.travel_mail_done(bigint, boolean, text, text, text) to service_role;
grant execute on function public.travel_mail_stop(text) to service_role;

-- Welcome email right after a new shop row is inserted (merchant/shop in travel_api).
create or replace function public.travel_mail_on_shop() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.travel_mail_kick('welcome', new.id);
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists travel_mail_welcome on public.travel_merchants;
create trigger travel_mail_welcome after insert on public.travel_merchants
  for each row execute function public.travel_mail_on_shop();

-- Daily at 02:07 UTC = 10:07 Malaysia, 09:07 Thailand / western Indonesia. cron.schedule with a name replaces the old job.
select cron.schedule('travel-mail-daily', '7 2 * * *', $$ select public.travel_mail_kick('daily') $$);

-- Checks:
--   select * from public.travel_mail_log order by id desc limit 20;
--   select * from public.travel_mail_due();
--   select id, status_code, left(content::text, 200) from net._http_response order by id desc limit 10;
--   select * from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'travel-mail-daily') order by start_time desc limit 5;

update public.travel_settings set v = 'all' where k = 'pay_open';
select k, v from public.travel_settings;
