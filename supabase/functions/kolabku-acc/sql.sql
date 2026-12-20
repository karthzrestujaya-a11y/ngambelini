create table if not exists kk_acc_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null, email text, business text, owner text, contact text, period text,
  cash_sales text, notes text, wants text, files jsonb not null default '[]'::jsonb,
  status text not null default 'new', quote text, admin_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table kk_acc_orders enable row level security;
create index if not exists kk_acc_orders_user on kk_acc_orders(user_id, created_at desc);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kk-acc', 'kk-acc', false, 15728640, array['application/pdf','image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;
