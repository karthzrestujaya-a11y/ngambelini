-- NBN Travel: Google Play purchases (25 Dec 2026). Run once before the Play app goes live. Safe to run again.
-- One Google order can only unlock one pass / photo pack (travel-pay stores it as bill_code 'play:<orderId>').
create unique index if not exists travel_orders_play_ref on public.travel_orders (bill_code) where bill_code like 'play:%';
