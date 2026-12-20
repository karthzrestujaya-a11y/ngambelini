-- 20 Dec 2026: same order table also takes company registration orders (sole prop new/renew, Sdn Bhd).
alter table kk_acc_orders add column if not exists kind text not null default 'accounts';
alter table kk_acc_orders add column if not exists details jsonb not null default '{}'::jsonb;
select count(*) as orders, count(*) filter (where kind='accounts') as accounts from kk_acc_orders;
