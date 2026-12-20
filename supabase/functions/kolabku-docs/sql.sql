-- KolabKu grant documents (20 Dec 2026). Run once in Supabase SQL editor.
create table if not exists public.kk_docs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null,            -- profile | plan | sales | letter
  title text,
  content jsonb not null,
  paid boolean not null default false,
  lang text,
  created_at timestamptz not null default now()
);
create index if not exists kk_docs_user on public.kk_docs (user_id, created_at desc);
alter table public.kk_docs enable row level security;
-- no policies: only the kolabku-docs function (service role) reads and writes this table.
