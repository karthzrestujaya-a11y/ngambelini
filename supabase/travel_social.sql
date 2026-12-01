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
