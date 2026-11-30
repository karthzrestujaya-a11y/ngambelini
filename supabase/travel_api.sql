-- NBN Travel Thailand: community, border queue, points, convoy groups and shop listings.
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

do $$ declare t text; begin
  foreach t in array array['travel_points','travel_queue','travel_places','travel_updates','travel_threads','travel_replies','travel_groups','travel_suggestions','travel_merchants'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop; end $$;
-- No policies: all access goes through travel_api (security definer).

create or replace function public.travel_name(p uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(raw_user_meta_data->>'full_name',''), nullif(raw_user_meta_data->>'name',''), split_part(email,'@',1)) from auth.users where id = p $$;

create or replace function public.travel_award(p_user uuid, p_kind text, p_town text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare want int; got int; places int; certs int; give int;
begin
  want := case p_kind when 'new_place' then 10 when 'cert_photo' then 20 when 'update' then 5 when 'upvoted_answer' then 2 else 0 end;
  select coalesce(sum(pts),0), count(*) filter (where kind='new_place'), count(*) filter (where kind='cert_photo') into got, places, certs
    from travel_points where user_id = p_user and created_at >= date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur') at time zone 'Asia/Kuala_Lumpur';
  if p_kind = 'new_place' and places >= 5 then return jsonb_build_object('ok', false, 'reason', 'daily_places'); end if;
  if p_kind = 'cert_photo' and certs >= 3 then return jsonb_build_object('ok', false, 'reason', 'daily_certs'); end if;
  give := greatest(0, least(want, 50 - got));
  insert into travel_points(user_id, kind, pts, town) values (p_user, p_kind, give, p_town);
  return jsonb_build_object('ok', true, 'points', give);
end $$;

create or replace function public.travel_level(p int) returns text language sql immutable as $$
  select case when p >= 1500 then 'Gold' when p >= 500 then 'Silver' when p >= 100 then 'Bronze' else null end $$;

create or replace function public.travel_api(p_path text, p_body jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); nm text; r jsonb; n int; v_town text; v_text text; v_title text; t record; g travel_groups;
  pass boolean; k text;
  bad text[] := array['scam link','judi','bet now','porn','bodoh','babi kau'];
  ok constant jsonb := '{"ok":true}';
begin
  if uid is not null then nm := travel_name(uid); end if;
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
      'note',note,'added_by_name',added_by_name,'halal_status',halal_status,'cert_status',cert_status,'has_photo',photo is not null,'source','community') order by created_at desc), '[]')
      into r from travel_places where not hidden and (p_body->>'town' is null or town = p_body->>'town');
    return jsonb_build_object('status', 200, 'body', r);
  elsif p_path = 'forum' then
    select coalesce(jsonb_agg(jsonb_build_object('id',th.id,'town',th.town,'topic',th.topic,'lang',th.lang,'title',th.title,'text',th.body,'by',th.user_id,'by_name',th.by_name,
      't', (extract(epoch from th.created_at)*1000)::bigint,
      'replies', coalesce((select jsonb_agg(jsonb_build_object('id',rp.id,'text',rp.body,'by',rp.user_id,'by_name',rp.by_name,'t',(extract(epoch from rp.created_at)*1000)::bigint,
        'up', to_jsonb(rp.up)) order by rp.created_at) from travel_replies rp where rp.thread_id = th.id and not rp.hidden), '[]')) order by th.created_at desc), '[]')
      into r from (select * from travel_threads where not hidden
        and (p_body->>'town' is null or town = p_body->>'town') and (p_body->>'topic' is null or topic = p_body->>'topic')
        and (p_body->>'lang' is null or coalesce(lang,'ms') = p_body->>'lang') order by created_at desc limit 100) th;
    return jsonb_build_object('status', 200, 'body', r);
  elsif p_path = 'leaderboard' then
    v_town := nullif(p_body->>'town','');
    return jsonb_build_object('status', 200, 'body', jsonb_build_object(
      'month', to_char(now() at time zone 'Asia/Kuala_Lumpur','YYYY-MM'),
      'top', coalesce((select jsonb_agg(x order by x->>'pts' desc) from (select jsonb_build_object('id',user_id,'name',travel_name(user_id),'pts',sum(pts),
          'level', travel_level((select coalesce(sum(pts),0)::int from travel_points p2 where p2.user_id = p.user_id))) x
        from travel_points p where created_at >= date_trunc('month', now()) and (v_town is null or town = v_town) group by user_id having sum(pts) > 0 order by sum(pts) desc limit 10) s), '[]'),
      'crowns', coalesce((select jsonb_agg(jsonb_build_object('town',town,'user_id',user_id,'name',travel_name(user_id),'title','Raja ' || town)) from (
        select distinct on (town) town, user_id from (select town, user_id, sum(pts) s from travel_points where created_at >= date_trunc('month', now()) and town is not null group by town, user_id) a order by town, s desc) c), '[]'),
      'hall_of_fame', coalesce((select jsonb_agg(jsonb_build_object('name',travel_name(user_id),'pts',s) order by s desc) from (
        select user_id, sum(pts) s from travel_points where created_at >= date_trunc('year', now()) group by user_id order by s desc limit 10) h), '[]')));
  elsif p_path = 'merchant/listings' then
    select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'town',town,'category',category,'halal',halal,'cuisine',cuisine,
      'halal_status', case when not halal then 'n/a' when cert_status='approved' then 'certified' else 'unknown' end,
      'area_address',coalesce(address,''),'featured',coalesce(featured_until > now(), false),'hunter_deal',coalesce(hunter_deal,''),'has_photo',photo is not null,'source','merchant')
      order by coalesce(featured_until > now(), false) desc, name), '[]') into r
      from travel_merchants where status = 'approved' and (p_body->>'town' is null or lower(town) = lower(p_body->>'town'));
    return jsonb_build_object('status', 200, 'body', r);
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
    if exists (select 1 from travel_places where town = v_town and regexp_replace(lower(name),'[^a-z0-9]','','g') = regexp_replace(lower(v_title),'[^a-z0-9]','','g')) then
      return jsonb_build_object('status',409,'body',jsonb_build_object('error','duplicate')); end if;
    r := travel_award(uid, 'new_place', v_town);
    if not (r->>'ok')::boolean then return jsonb_build_object('status',429,'body',jsonb_build_object('error', r->>'reason')); end if;
    n := (r->>'points')::int; k := coalesce(p_body->>'category','halal_restaurant');
    insert into travel_places(name, town, category, halal, cuisine, lat, lng, note, added_by, added_by_name, halal_status, photo)
      values (v_title, v_town, k, case k when 'halal_restaurant' then true when 'restaurant' then false else null end,
        case when p_body->>'cuisine' in ('malay','siam','chinese','indian','western') then p_body->>'cuisine' else '' end,
        nullif(p_body->>'lat','')::float8, nullif(p_body->>'lng','')::float8, left(p_body->>'note',300), uid, nm,
        case when k = 'halal_restaurant' then 'unknown' else 'n/a' end, left(p_body->>'photo', 1500000)) returning id into v_text;
    if coalesce(p_body->>'cert_photo','') <> '' and k = 'halal_restaurant' then
      r := travel_award(uid, 'cert_photo', v_town);
      if (r->>'ok')::boolean then update travel_places set cert_photo = left(p_body->>'cert_photo',1500000), cert_status = 'pending' where id = v_text; n := n + (r->>'points')::int; end if;
    end if;
    return jsonb_build_object('status',200,'body',jsonb_build_object('place', jsonb_build_object('id',v_text,'name',v_title,'town',v_town), 'points', n));

  elsif p_path = 'places/update' then
    if coalesce(p_body->>'note','') = '' or coalesce(p_body->>'place_id','') = '' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
    insert into travel_updates(place_id, note, user_id) values (left(p_body->>'place_id',20), left(p_body->>'note',300), uid);
    r := travel_award(uid, 'update', left(p_body->>'town',40));
    return jsonb_build_object('status',200,'body',jsonb_build_object('points', coalesce((r->>'points')::int,0)));

  elsif p_path in ('forum/thread','forum/reply') then
    v_text := left(trim(coalesce(p_body->>'text','')), 1500); v_title := left(trim(coalesce(p_body->>'title','')), 120);
    if exists (select 1 from unnest(bad) b where position(b in lower(v_title || ' ' || v_text)) > 0) then
      return jsonb_build_object('status',422,'body',jsonb_build_object('error','moderation')); end if;
    if p_path = 'forum/thread' then
      if v_title = '' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','title_required')); end if;
      insert into travel_threads(town, topic, lang, title, body, user_id, by_name) values (left(p_body->>'town',40), coalesce(left(p_body->>'topic',20),'food'),
        case when p_body->>'lang' in ('ms','en','zh','ta') then p_body->>'lang' else 'ms' end, v_title, v_text, uid, nm) returning id into k;
      return jsonb_build_object('status',200,'body',jsonb_build_object('id',k));
    else
      if v_text = '' or not exists (select 1 from travel_threads where id = p_body->>'thread_id') then return jsonb_build_object('status',400,'body',jsonb_build_object('error','bad_input')); end if;
      insert into travel_replies(thread_id, body, user_id, by_name) values (p_body->>'thread_id', v_text, uid, nm) returning id into k;
      return jsonb_build_object('status',200,'body',jsonb_build_object('id',k));
    end if;

  elsif p_path = 'forum/upvote' then
    select rp.*, th.town tt into t from travel_replies rp join travel_threads th on th.id = rp.thread_id where rp.id = p_body->>'reply_id';
    if not found or t.user_id = uid or uid = any(t.up) then return jsonb_build_object('status',400,'body',jsonb_build_object('error','not_allowed')); end if;
    update travel_replies set up = up || uid where id = t.id;
    if t.user_id is not null then perform travel_award(t.user_id, 'upvoted_answer', t.tt); end if;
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
        'section', case when halal then 'halal' else 'nonhalal' end) order by created_at) from travel_merchants where owner = uid), '[]')));
  elsif p_path = 'merchant/shop' then
    v_title := left(trim(coalesce(p_body->>'name','')), 80); v_town := left(trim(coalesce(p_body->>'town','')), 40);
    if v_title = '' or v_town = '' then return jsonb_build_object('status',400,'body',jsonb_build_object('error','name_town_required')); end if;
    if coalesce(p_body->>'id','') <> '' then
      update travel_merchants set name = v_title, town = v_town, category = coalesce(left(p_body->>'category',30), category),
        halal = coalesce((p_body->>'halal')::boolean, false), cuisine = left(p_body->>'cuisine',20), address = left(p_body->>'address',200),
        phone = left(p_body->>'phone',30), line_id = left(p_body->>'line_id',60), hunter_deal = left(p_body->>'hunter_deal',200),
        photo = coalesce(left(nullif(p_body->>'photo',''),1500000), photo),
        cert_photo = case when coalesce((p_body->>'halal')::boolean,false) then coalesce(left(nullif(p_body->>'cert_photo',''),1500000), cert_photo) else null end,
        cert_status = case when not coalesce((p_body->>'halal')::boolean,false) then null when coalesce(p_body->>'cert_photo','') <> '' then 'pending' else cert_status end,
        featured_until = case when halal is distinct from coalesce((p_body->>'halal')::boolean,false) then null else featured_until end,
        featured_status = case when halal is distinct from coalesce((p_body->>'halal')::boolean,false) then null else featured_status end
        where id = p_body->>'id' and owner = uid;
      if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    else
      if (select count(*) from travel_merchants where owner = uid) >= 10 then return jsonb_build_object('status',429,'body',jsonb_build_object('error','too_many_shops')); end if;
      insert into travel_merchants(owner, owner_email, name, town, category, halal, cuisine, address, phone, line_id, hunter_deal, photo, cert_photo, cert_status)
        values (uid, (select email from auth.users where id = uid), v_title, v_town, coalesce(left(p_body->>'category',30),'other'), coalesce((p_body->>'halal')::boolean,false),
          left(p_body->>'cuisine',20), left(p_body->>'address',200), left(p_body->>'phone',30), left(p_body->>'line_id',60), left(p_body->>'hunter_deal',200),
          left(nullif(p_body->>'photo',''),1500000), case when coalesce((p_body->>'halal')::boolean,false) then left(nullif(p_body->>'cert_photo',''),1500000) end,
          case when coalesce((p_body->>'halal')::boolean,false) and coalesce(p_body->>'cert_photo','') <> '' then 'pending' end);
    end if;
    return jsonb_build_object('status',200,'body',ok);
  elsif p_path = 'merchant/featured-request' then
    select * into t from travel_merchants where id = p_body->>'shop_id' and owner = uid;
    if not found then return jsonb_build_object('status',404,'body',jsonb_build_object('error','not_found')); end if;
    if t.featured_until > now() then return jsonb_build_object('status',400,'body',jsonb_build_object('error','already_featured')); end if;
    if (select count(*) from travel_merchants where town = t.town and halal = t.halal and (featured_until > now() or featured_status = 'requested')) >= 3 then
      return jsonb_build_object('status',409,'body',jsonb_build_object('error','slots_full')); end if;
    update travel_merchants set featured_status = 'requested' where id = t.id;
    return jsonb_build_object('status',200,'body',jsonb_build_object('ok',true,'status','requested','price_thb_month',500));
  end if;

  return jsonb_build_object('status',404,'body',jsonb_build_object('error','unknown_path'));
end $$;
revoke all on function public.travel_api(text, jsonb) from public;
grant execute on function public.travel_api(text, jsonb) to anon, authenticated;
revoke all on function public.travel_award(uuid, text, text) from public, anon, authenticated;
revoke all on function public.travel_name(uuid) from public, anon, authenticated;
