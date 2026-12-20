-- 20 Dec 2026: business plan preview before paying
alter table kk_docs add column if not exists locked boolean not null default false;
select count(*) as docs, count(*) filter (where locked) as locked from kk_docs;
