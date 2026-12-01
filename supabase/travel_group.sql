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
