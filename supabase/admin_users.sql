-- Admin > Users: who signed up, when they last logged in, where they came from, and what they paid for.
-- Run once in the Supabase SQL editor. Safe to run more than once.
-- Usage (admin only): select public.admin_users(30);
create or replace function public.admin_users(p_days int default 30)
returns jsonb language plpgsql security definer set search_path = public, auth stable as $$
declare since timestamptz := now() - make_interval(days => greatest(p_days, 1));
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return jsonb_build_object(
    'users_total',   (select count(*) from auth.users),
    'users_period',  (select count(*) from auth.users where created_at >= since),
    'active_period', (select count(*) from auth.users where last_sign_in_at >= since),
    'active_today',  (select count(*) from auth.users where last_sign_in_at >= date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur') at time zone 'Asia/Kuala_Lumpur'),
    'payers',        (select count(distinct user_id) from public.travel_orders where status = 'paid'),
    'revenue',       (select coalesce(sum(amount), 0) from public.travel_orders where status = 'paid'),
    'revenue_period',(select coalesce(sum(amount), 0) from public.travel_orders where status = 'paid' and paid_at >= since),
    'by_product',    (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select product, count(*) orders, sum(amount) amount from public.travel_orders
        where status = 'paid' group by product order by 2 desc) x),
    'users', (select coalesce(jsonb_agg(u order by u.last_seen desc nulls last), '[]'::jsonb) from (
        select au.id,
               au.email,
               coalesce(au.raw_user_meta_data->>'full_name', au.raw_user_meta_data->>'name', '') as name,
               au.created_at as joined,
               au.last_sign_in_at as last_seen,
               coalesce(au.raw_app_meta_data->>'provider', '') as provider,
               coalesce(au.raw_user_meta_data->>'ai_src', '') as ai_src,
               coalesce(au.raw_user_meta_data->>'ai_campaign', '') as ai_campaign,
               coalesce((select is_admin from public.profiles p where p.id = au.id), false) as is_admin,
               (select tp.pass_until from public.travel_profiles tp where tp.user_id = au.id) as pass_until,
               (select coalesce(sum(o.amount), 0) from public.travel_orders o where o.user_id = au.id and o.status = 'paid') as paid_total,
               (select coalesce(jsonb_agg(jsonb_build_object('product', o.product, 'amount', o.amount, 'status', o.status,
                         'at', coalesce(o.paid_at, o.created_at), 'channel', o.pay_channel) order by o.created_at desc), '[]'::jsonb)
                  from public.travel_orders o where o.user_id = au.id and o.status <> 'pending') as orders
        from auth.users au
        where au.created_at >= since or au.last_sign_in_at >= since
           or exists (select 1 from public.travel_orders o where o.user_id = au.id and o.status = 'paid')
        limit 1000) u)
  );
end $$;
revoke all on function public.admin_users(int) from public, anon;
grant execute on function public.admin_users(int) to authenticated;
