-- NBN Travel Thailand: Trip Pass / Photo Pack payments via toyyibPay. Safe to run more than once.
create table if not exists public.travel_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pass_until timestamptz,
  photo_credits int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.travel_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product text not null check (product in ('pass','photo_pack')),
  amount numeric(10,2) not null,
  bill_code text,
  status text not null default 'pending' check (status in ('pending','paid','failed')),
  pay_channel text,
  refno text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists travel_orders_user on public.travel_orders(user_id, created_at desc);
create table if not exists public.travel_settings (k text primary key, v text);
insert into public.travel_settings(k, v) values ('pay_open', 'testers') on conflict (k) do nothing;

alter table public.travel_profiles enable row level security;
alter table public.travel_orders enable row level security;
alter table public.travel_settings enable row level security;
drop policy if exists "own travel profile" on public.travel_profiles;
create policy "own travel profile" on public.travel_profiles for select using (auth.uid() = user_id);
drop policy if exists "own travel orders" on public.travel_orders;
create policy "own travel orders" on public.travel_orders for select using (auth.uid() = user_id);
-- No insert/update policies: only the travel-pay function (service role) writes.

-- Marks an order paid once and gives the product. Called only by the travel-pay function.
create or replace function public.travel_fulfil(p_order uuid, p_refno text, p_channel text)
returns boolean language plpgsql security definer set search_path = public as $$
declare o travel_orders;
begin
  select * into o from travel_orders where id = p_order for update;
  if not found or o.status = 'paid' then return false; end if;
  update travel_orders set status = 'paid', paid_at = now(), refno = p_refno, pay_channel = p_channel where id = p_order;
  insert into travel_profiles(user_id) values (o.user_id) on conflict do nothing;
  if o.product = 'pass' then
    update travel_profiles set pass_until = greatest(coalesce(pass_until, now()), now()) + interval '7 days' where user_id = o.user_id;
  else
    update travel_profiles set photo_credits = photo_credits + 10 where user_id = o.user_id;
  end if;
  return true;
end $$;
revoke all on function public.travel_fulfil(uuid, text, text) from public, anon, authenticated;

-- ---- NBN Travel AI (travel-ai function): usage counts and saved plans ----
create table if not exists public.travel_usage (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists travel_usage_user on public.travel_usage(user_id, kind, created_at desc);
create table if not exists public.travel_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.travel_usage enable row level security;
alter table public.travel_plans enable row level security;
drop policy if exists "own travel plans" on public.travel_plans;
create policy "own travel plans" on public.travel_plans for select using (auth.uid() = user_id);
