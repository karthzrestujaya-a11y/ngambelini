-- NBN Travel: follow-up emails to MEMBERS (people who sign up on the Travel pages). 6 Dec 2026.
--   * welcome  - right after sign-up (the Travel page calls the edge function member-mail with the member's token);
--                the daily run also sends any welcome that was missed (sign-ups logged as events ev='join', detail 'travel:%').
--   * reminder - ONE email 3 days after the welcome, only if the member has not come back
--                (no 'seen' ping, no AI use, no new plan, no new sign-in since 12 hours after the welcome).
-- Each email goes at most once per member (unique user_id + kind). Unsubscribed members (kind 'unsub') get nothing more.
-- Sending is done by the edge function member-mail (Resend, same sender as travel-mail).
-- ADDITIVE ONLY: one new table (member_mail_log), new functions, one new cron job (member-mail-daily).
-- Needs travel_mail.sql (table travel_mail_config with the private key) — already live.
-- Safe to run more than once.  DO NOT RUN until Kaarti approves (see NBN_TRAVEL_FIX_REPORT.txt).

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

create table if not exists public.member_mail_log (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('welcome','reminder','seen','unsub')),
  email text,
  lang text,
  country text,
  status text not null default 'sending' check (status in ('sending','sent','failed','skipped','noted')),
  tries int not null default 1,
  provider_id text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind));
create index if not exists member_mail_log_kind on public.member_mail_log(kind, created_at);
alter table public.member_mail_log enable row level security;
-- No policies: only the service role / security-definer functions below touch this table.

-- Member came back (Travel page, at most once a day): keeps one 'seen' row per member with the latest time.
create or replace function public.member_mail_seen(p_user uuid)
returns void language sql security definer set search_path = public as $$
  insert into member_mail_log(user_id, kind, status) values (p_user, 'seen', 'noted')
    on conflict (user_id, kind) do update set updated_at = now() $$;

create or replace function public.member_mail_unsub(p_user uuid)
returns void language sql security definer set search_path = public as $$
  insert into member_mail_log(user_id, kind, status) select p_user, 'unsub', 'noted' where exists (select 1 from auth.users where id = p_user)
    on conflict (user_id, kind) do nothing $$;

-- Has the member come back since the welcome (+12 h)?
create or replace function public.member_mail_came_back(p_user uuid, p_since timestamptz)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from member_mail_log where user_id = p_user and kind = 'seen' and updated_at > p_since)
      or exists (select 1 from travel_usage where user_id = p_user and created_at > p_since)
      or exists (select 1 from travel_plans where user_id = p_user and updated_at > p_since)
      or exists (select 1 from auth.users where id = p_user and last_sign_in_at > p_since) $$;

-- Members who need an email now: (user_id, kind). Used by the daily run.
create or replace function public.member_mail_due()
returns table (user_id uuid, kind text) language sql stable security definer set search_path = public as $$
  with c as (
    select distinct e.user_id, 'welcome'::text as kind from events e
      where e.ev = 'join' and e.detail like 'travel:%' and e.user_id is not null and e."at" > now() - interval '2 days'
    union all
    select w.user_id, 'reminder' from member_mail_log w
      where w.kind = 'welcome' and w.status = 'sent'
        and w.created_at <= now() - interval '3 days' and w.created_at > now() - interval '10 days'
        and not public.member_mail_came_back(w.user_id, w.created_at + interval '12 hours'))
  select c.user_id, c.kind from c
    left join member_mail_log l on l.user_id = c.user_id and l.kind = c.kind
    where not exists (select 1 from member_mail_log u where u.user_id = c.user_id and u.kind = 'unsub')
      and (l.id is null
       or (l.status = 'failed' and l.tries < 3)
       or (l.status = 'sending' and l.updated_at < now() - interval '1 hour' and l.tries < 3))
    order by 2 desc, 1 $$;

-- Atomically reserve one email. Returns {log_id, email, lang, country} or null if it must not be sent.
-- Language/country: from the welcome call (the page language), else the welcome row, else BM / Thailand.
create or replace function public.member_mail_claim(p_user uuid, p_kind text, p_lang text default null, p_country text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_email text; v_created timestamptz; v_id bigint; v_lang text; v_cc text; v_skip text;
begin
  if p_kind not in ('welcome','reminder') then return null; end if;
  select lower(trim(email)), created_at into v_email, v_created from auth.users where id = p_user;
  if not found then return null; end if;
  select coalesce(p_lang, w.lang), coalesce(p_country, w.country) into v_lang, v_cc
    from (select 1) x left join member_mail_log w on w.user_id = p_user and w.kind = 'welcome';
  v_lang := case when v_lang in ('ms','en','zh','ta') then v_lang else 'ms' end;
  v_cc := case when v_cc in ('TH','MY','ID') then v_cc else 'TH' end;
  if v_email is null or v_email not like '%_@_%._%' then v_skip := 'no_email';
  elsif exists (select 1 from member_mail_log where user_id = p_user and kind = 'unsub') then v_skip := 'unsubscribed';
  elsif p_kind = 'welcome' and v_created < now() - interval '3 days' then v_skip := 'too_old';
  elsif p_kind = 'reminder' and not exists (select 1 from member_mail_log where user_id = p_user and kind = 'welcome' and status = 'sent'
        and created_at <= now() - interval '3 days') then v_skip := 'not_due';
  elsif p_kind = 'reminder' and public.member_mail_came_back(p_user, (select created_at + interval '12 hours' from member_mail_log where user_id = p_user and kind = 'welcome')) then v_skip := 'came_back';
  end if;
  if v_skip is not null then
    if v_skip not in ('not_due') then
      insert into member_mail_log(user_id, kind, email, lang, country, status, error) values (p_user, p_kind, v_email, v_lang, v_cc, 'skipped', v_skip)
        on conflict (user_id, kind) do update set status = 'skipped', error = v_skip, updated_at = now() where member_mail_log.status = 'failed';
    end if;
    return null;
  end if;
  insert into member_mail_log(user_id, kind, email, lang, country) values (p_user, p_kind, v_email, v_lang, v_cc)
    on conflict (user_id, kind) do update set status = 'sending', tries = member_mail_log.tries + 1, error = null, updated_at = now(), email = excluded.email
      where (member_mail_log.status = 'failed' and member_mail_log.tries < 3)
         or (member_mail_log.status = 'sending' and member_mail_log.updated_at < now() - interval '1 hour' and member_mail_log.tries < 3)
    returning id into v_id;
  if v_id is null then return null; end if;
  return jsonb_build_object('log_id', v_id, 'email', v_email, 'lang', v_lang, 'country', v_cc);
end $$;

create or replace function public.member_mail_done(p_id bigint, p_ok boolean, p_provider text, p_error text)
returns void language sql security definer set search_path = public as $$
  update member_mail_log set status = case when p_ok then 'sent' else 'failed' end, provider_id = p_provider,
    error = left(p_error, 300), updated_at = now() where id = p_id $$;

-- Calls the edge function (async, via pg_net). Never raises.
create or replace function public.member_mail_kick(p_action text, p_extra jsonb default '{}')
returns bigint language plpgsql security definer set search_path = public, extensions as $$
declare v_key text; v_req bigint;
begin
  select v into v_key from travel_mail_config where k = 'key';
  select net.http_post(url := 'https://okotkpoagvnrktpsftap.supabase.co/functions/v1/member-mail',
    body := coalesce(p_extra, '{}'::jsonb) || jsonb_build_object('action', p_action),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-mail-key', v_key),
    timeout_milliseconds := 120000) into v_req;
  return v_req;
exception when others then
  raise warning 'member_mail_kick failed: %', sqlerrm;
  return null;
end $$;

-- Sample email to any address, e.g.  select public.member_mail_test('kaarti@rjd7.com', 'reminder', 'ta', 'MY');
create or replace function public.member_mail_test(p_to text, p_kind text default 'welcome', p_lang text default 'en', p_country text default 'TH')
returns bigint language sql security definer set search_path = public as $$
  select public.member_mail_kick('test', jsonb_build_object('to', p_to, 'kind', p_kind, 'lang', p_lang, 'country', p_country)) $$;

revoke all on function public.member_mail_seen(uuid) from public, anon, authenticated;
revoke all on function public.member_mail_unsub(uuid) from public, anon, authenticated;
revoke all on function public.member_mail_came_back(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.member_mail_due() from public, anon, authenticated;
revoke all on function public.member_mail_claim(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.member_mail_done(bigint, boolean, text, text) from public, anon, authenticated;
revoke all on function public.member_mail_kick(text, jsonb) from public, anon, authenticated;
revoke all on function public.member_mail_test(text, text, text, text) from public, anon, authenticated;
grant execute on function public.member_mail_seen(uuid) to service_role;
grant execute on function public.member_mail_unsub(uuid) to service_role;
grant execute on function public.member_mail_due() to service_role;
grant execute on function public.member_mail_claim(uuid, text, text, text) to service_role;
grant execute on function public.member_mail_done(bigint, boolean, text, text) to service_role;

-- Daily at 03:13 UTC = 11:13 Malaysia (after travel-mail-daily at 10:07). cron.schedule with a name replaces the old job.
select cron.schedule('member-mail-daily', '13 3 * * *', $$ select public.member_mail_kick('daily') $$);

-- Checks:
--   select kind, status, count(*) from public.member_mail_log group by 1,2 order by 1,2;
--   select * from public.member_mail_due();
--   select * from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'member-mail-daily') order by start_time desc limit 5;
-- Undo (if ever needed):  select cron.unschedule('member-mail-daily');
