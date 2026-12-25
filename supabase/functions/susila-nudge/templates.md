# NBN Susila.ai WhatsApp templates — DRAFT for Kaarti's approval (NOT submitted to 360dialog)

Generated from supabase/functions/susila-nudge/texts.ts on 25 Dec 2026. Edit texts.ts, then regenerate.

- Goal: people tap **Berhenti** or **Kurangkan** instead of blocking us (blocks hurt the 016 number's Meta quality rating).
- Every template has 2 quick-reply buttons: ms "Berhenti" / "Kurangkan", en "Stop" / "Less" (payloads STOP / KURANG).
- Each version is its own template so messages never look copy-pasted (never the same version twice in a row).
- Category: Utility for "reward ready" and "reward waiting"; Marketing for the others.
- Header: image, a real NBN page screenshot (800x418) in img/wa/.
- Language: ms (Malay) and en (English). Malaysian numbers only.


## 1. Ganjaran sedia (reward ready, only when RM5+ so it can really be withdrawn)
Header image: `img/wa/rewards.jpg`

**nbn_reward_ready_1** (ms) — variables: {{1}}=name, {{2}}=amount, {{3}}=link — buttons: [Berhenti] [Kurangkan]

```
Hai {{1}}, ganjaran RM{{2}} awak dah sedia. Boleh keluarkan terus ke DuitNow: {{3}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_reward_ready_2** (ms) — variables: {{1}}=name, {{2}}=amount, {{3}}=link — buttons: [Berhenti] [Kurangkan]

```
Salam {{1}}, Shopee dah sahkan. RM{{2}} dah masuk, tinggal tekan keluarkan je: {{3}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_reward_ready_3** (ms) — variables: {{1}}=name, {{2}}=amount, {{3}}=link — buttons: [Berhenti] [Kurangkan]

```
Hai {{1}}, berita baik. RM{{2}} ganjaran awak sedia untuk dikeluarkan ke DuitNow: {{3}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_reward_ready_1** (en) — variables: {{1}}=name, {{2}}=amount, {{3}}=link — buttons: [Stop] [Less]

```
Hi {{1}}, your RM{{2}} reward is ready. You can withdraw it to DuitNow here: {{3}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

**nbn_reward_ready_2** (en) — variables: {{1}}=name, {{2}}=amount, {{3}}=link — buttons: [Stop] [Less]

```
Hello {{1}}, Shopee has confirmed it. RM{{2}} is ready for you to withdraw: {{3}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

**nbn_reward_ready_3** (en) — variables: {{1}}=name, {{2}}=amount, {{3}}=link — buttons: [Stop] [Less]

```
Hi {{1}}, good news. Your RM{{2}} reward is ready to go to DuitNow: {{3}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

## 2. Ganjaran masih menunggu (reward waiting)
Header image: `img/wa/waiting.jpg`

**nbn_reward_waiting_1** (ms) — variables: {{1}}=name, {{2}}=amount, {{3}}=item — buttons: [Berhenti] [Kurangkan]

```
Hai {{1}}, cuma nak update. Ganjaran RM{{2}} untuk {{3}} masih tunggu Shopee sahkan. Saya bagitahu bila dah sedia.

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_reward_waiting_2** (ms) — variables: {{1}}=name, {{2}}=item, {{3}}=amount — buttons: [Berhenti] [Kurangkan]

```
Salam {{1}}, order {{2}} awak dah direkod. RM{{3}} sedang menunggu pengesahan Shopee, biasanya lepas barang sampai.

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_reward_waiting_1** (en) — variables: {{1}}=name, {{2}}=amount, {{3}}=item — buttons: [Stop] [Less]

```
Hi {{1}}, just an update. Your RM{{2}} reward for {{3}} is still waiting for Shopee to confirm. I'll tell you when it's ready.

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

**nbn_reward_waiting_2** (en) — variables: {{1}}=name, {{2}}=item, {{3}}=amount — buttons: [Stop] [Less]

```
Hello {{1}}, your {{2}} order is recorded. RM{{3}} is waiting for Shopee to confirm, usually after the item arrives.

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

## 3. Harga turun barang yang dilihat (price drop)
Header image: `img/wa/item.jpg`

**nbn_price_drop_1** (ms) — variables: {{1}}=name, {{2}}=item, {{3}}=old, {{4}}=new, {{5}}=link — buttons: [Berhenti] [Kurangkan]

```
Hai {{1}}, {{2}} yang awak tengok hari tu dah turun dari RM{{3}} ke RM{{4}}. Kalau masih nak: {{5}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_price_drop_2** (ms) — variables: {{1}}=name, {{2}}=item, {{3}}=new, {{4}}=old, {{5}}=link — buttons: [Berhenti] [Kurangkan]

```
Salam {{1}}, harga {{2}} sekarang RM{{3}} (sebelum ni RM{{4}}). Saya ingat awak ada tengok: {{5}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_price_drop_1** (en) — variables: {{1}}=name, {{2}}=item, {{3}}=old, {{4}}=new, {{5}}=link — buttons: [Stop] [Less]

```
Hi {{1}}, the {{2}} you looked at dropped from RM{{3}} to RM{{4}}. If you still want it: {{5}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

**nbn_price_drop_2** (en) — variables: {{1}}=name, {{2}}=item, {{3}}=new, {{4}}=old, {{5}}=link — buttons: [Stop] [Less]

```
Hello {{1}}, {{2}} is now RM{{3}} (was RM{{4}}). I remembered you were looking at it: {{5}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

## 4. Tip trip yang dirancang (travel)
Header image: `img/wa/travel.jpg`

**nbn_trip_1** (ms) — variables: {{1}}=name, {{2}}=place, {{3}}=deal, {{4}}=link — buttons: [Berhenti] [Kurangkan]

```
Hai {{1}}, untuk trip {{2}} awak: {{3}}. Butiran sini: {{4}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_trip_2** (ms) — variables: {{1}}=name, {{2}}=place, {{3}}=deal, {{4}}=link — buttons: [Berhenti] [Kurangkan]

```
Salam {{1}}, tengah rancang {{2}}? Satu tip: {{3}}. {{4}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_trip_1** (en) — variables: {{1}}=name, {{2}}=place, {{3}}=deal, {{4}}=link — buttons: [Stop] [Less]

```
Hi {{1}}, for your {{2}} trip: {{3}}. Details here: {{4}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

**nbn_trip_2** (en) — variables: {{1}}=name, {{2}}=place, {{3}}=deal, {{4}}=link — buttons: [Stop] [Less]

```
Hello {{1}}, still planning {{2}}? One tip: {{3}}. {{4}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

## 5. Lama tak nampak, dengan 1 tawaran sebenar (come back)
Header image: `img/wa/home.jpg`

**nbn_comeback_1** (ms) — variables: {{1}}=name, {{2}}=deal, {{3}}=link — buttons: [Berhenti] [Kurangkan]

```
Hai {{1}}, lama tak nampak. Satu yang mungkin berguna: {{2}}. {{3}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_comeback_2** (ms) — variables: {{1}}=name, {{2}}=deal, {{3}}=link — buttons: [Berhenti] [Kurangkan]

```
Salam {{1}}, ada satu benda saya rasa awak suka: {{2}}. {{3}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_comeback_1** (en) — variables: {{1}}=name, {{2}}=deal, {{3}}=link — buttons: [Stop] [Less]

```
Hi {{1}}, haven't seen you in a while. One thing that might help: {{2}}. {{3}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

**nbn_comeback_2** (en) — variables: {{1}}=name, {{2}}=deal, {{3}}=link — buttons: [Stop] [Less]

```
Hello {{1}}, there's one thing I think you'd like: {{2}}. {{3}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

## 6. Ahli baharu hari 1 / hari 3 (welcome)
Header image: `img/wa/howto.jpg`

**nbn_welcome_1** (ms) — variables: {{1}}=name, {{2}}=link — buttons: [Berhenti] [Kurangkan]

```
Hai {{1}}, terima kasih daftar NBN. Caranya senang: tampal link Shopee dalam NBN, beli macam biasa, ganjaran masuk akaun awak. {{2}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_welcome_2** (ms) — variables: {{1}}=name, {{2}}=link — buttons: [Berhenti] [Kurangkan]

```
Salam {{1}}, selamat datang. Sebelum beli di Shopee, tampal link dalam NBN dulu, lepas tu ganjaran dikira untuk awak. {{2}}

Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan
(Susila.ai)
```

**nbn_welcome_1** (en) — variables: {{1}}=name, {{2}}=link — buttons: [Stop] [Less]

```
Hi {{1}}, thanks for joining NBN. It's simple: paste a Shopee link in NBN, buy as usual, and the reward goes to your account. {{2}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```

**nbn_welcome_2** (en) — variables: {{1}}=name, {{2}}=link — buttons: [Stop] [Less]

```
Hello {{1}}, welcome. Before you buy on Shopee, paste the link in NBN first, then the reward is counted for you. {{2}}

Reply STOP to stop · LESS for 1 message a month
(Susila.ai)
```
