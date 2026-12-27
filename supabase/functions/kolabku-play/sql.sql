-- KolabKu Google Play renewals (27 Dec 2026). Run once in Supabase > SQL Editor.
-- Which user owns each Play subscription purchase token. Filled by kolabku-play when the app verifies a purchase;
-- read when Google sends a monthly renewal notification (it carries the token, not the user).
create table if not exists kk_play_tokens (
  purchase_token text primary key,
  user_id uuid not null,
  product_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kk_play_tokens_user on kk_play_tokens(user_id);
alter table kk_play_tokens enable row level security; -- no policies: only the service role (edge function) reads/writes
