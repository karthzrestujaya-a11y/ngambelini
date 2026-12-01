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
