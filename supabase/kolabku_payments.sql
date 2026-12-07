-- KolabKu: one row per paid Stripe checkout or renewal invoice (stops double credits)
create table if not exists public.kk_payments (
  ref text primary key,
  user_id uuid not null,
  plan text not null,
  amount bigint,
  currency text,
  created_at timestamptz default now()
);
alter table public.kk_payments enable row level security;
