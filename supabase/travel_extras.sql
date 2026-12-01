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
