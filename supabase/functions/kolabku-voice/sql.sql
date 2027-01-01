-- KolabKu own voice (1 Jan 2027, test stage). One row per seller; only the server can read or write it.
create table if not exists public.kk_voices (user_id uuid primary key references auth.users(id) on delete cascade, voice_id text not null, mode text, lang text, consent_text text, consent_at timestamptz, created_at timestamptz not null default now());
alter table public.kk_voices enable row level security;
