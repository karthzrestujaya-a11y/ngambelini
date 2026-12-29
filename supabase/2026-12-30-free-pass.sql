-- NBN: Shopee purchase of RM50 or more = 1 free Travel Pass (Kaarti, 30 Dec 2026).
-- NOT RUN YET. Review, then run once in the Supabase SQL editor AFTER travel_pay.sql and pilot_stats.sql.
-- Safe to run more than once.
-- Rule: when a Shopee click (platform is Shopee (listing platform first, then clicks.platform, any letter case), price_rm >= 50) becomes confirmed / received / paid,
-- the member earns ONE free pass for that order (one order = one pass, never twice, even if the status moves back and forth).
-- A free pass is kept as a credit; the member uses it to add 7 days to travel_profiles.pass_until (same length as a paid pass).

create table if not exists public.travel_free_passes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  click_id bigint not null,
  order_rm numeric(10,2),
  earned_at timestamptz not null default now(),
  used_at timestamptz
);
-- one pass per order
create unique index if not exists travel_free_passes_click on public.travel_free_passes(click_id);
create index if not exists travel_free_passes_user on public.travel_free_passes(user_id, used_at);

alter table public.travel_free_passes enable row level security;
drop policy if exists "own free passes" on public.travel_free_passes;
create policy "own free passes" on public.travel_free_passes for select using (auth.uid() = user_id);
-- no insert/update policies: only the trigger and the functions below write.

-- Give the pass when a qualifying click is confirmed.
create or replace function public.travel_free_pass_award()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null
     and lower(coalesce((select l.platform from listings l where l.id = new.listing_id), new.platform, 'shopee')) = 'shopee'
     and coalesce(new.price_rm, 0) >= 50
     and new.status in ('confirmed', 'received', 'paid') then
    insert into travel_free_passes(user_id, click_id, order_rm)
    values (new.user_id, new.id, new.price_rm)
    on conflict (click_id) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.travel_free_pass_award() from public, anon, authenticated;

drop trigger if exists clicks_free_pass on public.clicks;
create trigger clicks_free_pass after insert or update of status, price_rm, platform, listing_id on public.clicks
  for each row execute function public.travel_free_pass_award();

-- Back-fill orders that already qualify (runs once; duplicates are skipped).
insert into public.travel_free_passes(user_id, click_id, order_rm, earned_at)
select c.user_id, c.id, c.price_rm, coalesce(c.confirmed_at, now())
  from public.clicks c
 where c.user_id is not null
   and lower(coalesce((select l.platform from listings l where l.id = c.listing_id), c.platform, 'shopee')) = 'shopee'
   and coalesce(c.price_rm, 0) >= 50
   and c.status in ('confirmed', 'received', 'paid')
on conflict (click_id) do nothing;

-- Shown in the app (Tempah and Duit Balik tabs).
create or replace function public.my_free_passes()
returns table (earned int, available int)
language sql security definer set search_path = public stable as $$
  select count(*)::int, count(*) filter (where used_at is null)::int
    from travel_free_passes where user_id = auth.uid();
$$;
revoke all on function public.my_free_passes() from public, anon;
grant execute on function public.my_free_passes() to authenticated;

-- Use one free pass: +7 days of Travel Pass. Returns the new pass_until, or null if none left.
create or replace function public.use_free_pass()
returns timestamptz language plpgsql security definer set search_path = public as $$
declare p uuid; u timestamptz;
begin
  if auth.uid() is null then raise exception 'Log in first'; end if;
  select id into p from travel_free_passes
   where user_id = auth.uid() and used_at is null order by earned_at limit 1 for update skip locked;
  if p is null then return null; end if;
  update travel_free_passes set used_at = now() where id = p;
  insert into travel_profiles(user_id) values (auth.uid()) on conflict do nothing;
  update travel_profiles set pass_until = greatest(coalesce(pass_until, now()), now()) + interval '7 days'
   where user_id = auth.uid() returning pass_until into u;
  return u;
end $$;
revoke all on function public.use_free_pass() from public, anon;
grant execute on function public.use_free_pass() to authenticated;
