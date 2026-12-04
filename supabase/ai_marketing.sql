-- Users who came from our AI ads (marked by /attrib.js into auth user_metadata).
-- Run once in the Supabase SQL editor. Safe to run more than once.
-- Usage (admin only): select public.admin_ai_users(30);
create or replace function public.admin_ai_users(p_days int default 30)
returns jsonb language plpgsql security definer set search_path = public, auth stable as $$
declare since timestamptz := now() - make_interval(days => greatest(p_days, 1));
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return jsonb_build_object(
    'ai_users_total', (select count(*) from auth.users where raw_user_meta_data->>'ai_marketing' = 'true'),
    'ai_visits', (select count(distinct sid) from public.events where ev = 'visit' and src like 'ai\_%' and "at" >= since),
    'all_visits', (select count(distinct sid) from public.events where ev = 'visit' and "at" >= since),
    'all_signups', (select count(*) from auth.users where created_at >= since),
    'visits_by_src', (select coalesce(jsonb_agg(x order by x.visits desc), '[]'::jsonb) from (
        select src, count(distinct sid) visits from public.events
        where ev = 'visit' and src like 'ai\_%' and "at" >= since group by src) x),
    'ai_users_period', (select count(*) from auth.users where raw_user_meta_data->>'ai_marketing' = 'true' and created_at >= since),
    'by_campaign', (select coalesce(jsonb_agg(x order by x.users desc), '[]'::jsonb) from (
        select coalesce(raw_user_meta_data->>'ai_src', '?') ai_src,
               coalesce(raw_user_meta_data->>'ai_campaign', '') ai_campaign,
               count(*) users
        from auth.users
        where raw_user_meta_data->>'ai_marketing' = 'true' and created_at >= since
        group by 1, 2) x),
    'users', (select coalesce(jsonb_agg(u order by u.joined desc), '[]'::jsonb) from (
        select email, created_at joined,
               raw_user_meta_data->>'ai_src' ai_src,
               raw_user_meta_data->>'ai_campaign' ai_campaign
        from auth.users
        where raw_user_meta_data->>'ai_marketing' = 'true' and created_at >= since
        limit 500) u)
  );
end $$;
revoke all on function public.admin_ai_users(int) from public, anon;
grant execute on function public.admin_ai_users(int) to authenticated;
