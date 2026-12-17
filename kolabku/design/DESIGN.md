# KolabKu design guide

This is the agreed UI/UX for KolabKu, approved by Kaarti on 9 Dec 2026.
Follow it for every new screen, button or feature, so the app keeps one look.

- Live clickable mockup: `kolabku/design/mockup.html` (open it in a browser). It is the visual source of truth.
- Logos: `kolabku/design/*.svg`

## 1. Concept

**"Rakam sekali, jual di mana-mana."** One video becomes 7 countries (MY, ID, PH, TH, VN, BR, IN).

The users are small sellers and TikTok affiliates, using a phone, often inside the TikTok in-app browser.

**Rule zero: "jangan menyusahkan orang"** (don't make it hard for people). That means:

- **One main action per screen.** It is one pink button, pinned to the bottom of the screen.
- **Short words.** One sentence of help, never a paragraph. Plain everyday language, no tech words.
- **Hide the extras.** Advanced options sit in a folded "Pilihan video" panel. The panel shows a one-line summary, e.g. "3 dipilih · TikTok".
- **Say the cost before the tap.** Examples: "Buat video · percuma", "guna 1 video AI".
- **Friendly, light and clean.** Use a warm off-white background and white cards. Pink is the only strong colour.
- **No emoji in the UI.** Use the line icons (section 5) instead. The live app's emoji should be replaced by icons over time.

## 2. Colours

| Token | Hex | Use |
|---|---|---|
| `--acc` | `#E0335F` | Brand pink: main buttons, selected state, links, active tab |
| `--accSoft` | `#FDEBEF` | Selected chip or segment background, soft pink panels |
| icon tile | `#FCE8EE` | Background of tool icon tiles |
| `--bg` | `#FAF7F4` | Page background (warm off-white) |
| `--card` | `#FFFFFF` | Cards, inputs, ghost buttons, tab bar |
| `--ink` | `#1F1B24` | Main text, toast background |
| `--mute` | `#6E6875` | Secondary text, hints, inactive tabs |
| `--line` | `#ECE6E1` | Borders and dividers |
| `--ok` | `#14866D` | Success and "what works" (green) |
| `--okSoft` | `#E3F4EE` | Success panel background |
| warn | `#E8A317` | Medium score, "fix this" dot, score ring and bar |
| warn soft | `#FFF7E0`, border `#F3DFA2` | Promo or notice box |
| risk soft | `#FFF4F6`, border `#F6C9D4`, text `#B4234A` | Ban-word risk box, flagged words |

The light theme is the only theme. Do not bring back the old dark UI.

## 3. Fonts

- **Plus Jakarta Sans** (weights 400, 500, 600, 700, 800) is used for all text.
- **Geist Mono** (weights 500, 600) is used only for codes and counters: credits ("3"), times ("0:24"), scores ("58/100"), country tags ("MY"), promo codes ("LAUNCH50").
- **Prices are NOT mono.** Write prices ("RM18.50") in Plus Jakarta Sans 800, pink, so they match the plan name next to them.

Load both fonts from Google Fonts:

```html
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Geist+Mono:wght@500;600&display=swap" rel="stylesheet">
```

| Style | Size / weight | Notes |
|---|---|---|
| Body | 16px / 400, line-height 1.45 | |
| H1 (login hero) | 24–28px / 700 | letter-spacing -0.5px |
| H2 (screen title) | 23px / 700 | letter-spacing -0.3px |
| H3 / card title | 15–18px / 600 | |
| Sub / help text | 13.5–14px, `--mute` | |
| Label above a field | 14px / 600 | |
| Tab label | 12px / 500 | |
| Inputs | 16px | Stops iPhone from zooming in |

## 4. Layout

- Design for mobile first, at 390px wide. Side padding is 20px.
- **Top bar** (home and tab screens): logo on the left, language chip on the right. It stays at the top when the page scrolls (sticky), on a `--bg` background.
- **Back bar** (inner screens): a back arrow, then the title. It is 44px tall, 17px / 600.
- **Footer CTA**: the main button stays at the bottom while the page scrolls (sticky). It sits on `--bg`, with 24px of bottom padding.
- **Bottom tabs (5)**: Utama, Contoh, **+** (pink circle in the centre), Terbaru, Akaun.
  - White background, 1px top border.
  - The active tab is pink.
  - On scrolling pages, leave space so the last button is never hidden under the tabs.
- Spacing steps: 4, 6, 8, 10, 12, 14, 18, 24px.
- Corner radius:
  - inputs and rows: 12px
  - cards and segment groups: 14px
  - big buttons and option cards: 16px
  - icon tiles and pills: 18px
  - chips: 999px (fully round)

## 5. Components

### Buttons

| Type | Look | When |
|---|---|---|
| **Primary** `.btn` | Full width, 54px high, radius 16, pink background, white 16px / 700 | The one main action on the screen |
| **Ghost** `.btn.ghost` | Same size, white background, 1px `--line` border, `--ink` text | Second action: "Nanti dulu", "Pilih video lain", "Muat turun video" |
| **Small** `.btn.sm` | 36px high, auto width, 14px text | Inline actions: "Salin", "Pilih" on a plan card |
| **Pill** `.pill` | 56px high, radius 18, icon plus label, scrolls sideways | Home quick actions. Use `.pill.main` (pink) for the most important one |
| **Text link** | Pink 13px / 600, no border | Small extras: "atau taip", "Lihat semua" |

- Pressed state: scale to 0.98.
- Disabled state: opacity 0.4.
- Put the cost on the button when there is one, e.g. "Edit gambar · guna 1 sunting gambar".
- Use at most one primary button per screen.

### Selection

- **Segment** `.seg`: a white group with radius 14. The selected item gets `--accSoft` background and pink text. Use it for 2–4 short choices, like platform, length, tone, style or posts per day.
- **Chips** `.chips span`: round pills that wrap onto several lines. The selected chip gets a pink border, `--accSoft` background and pink text. Use them for countries and categories.
- **Option card** `.opt`: a big tappable row with a flag or icon plus a label. Use it for the country step.
- **Checkbox row** `.o2`: a 22px rounded square, bold label and a mute sub-line. The sub-line shows the cost or the balance left.
- **Toggle**: 40×24, grey when off, pink when on. If a toggle is paid-only, show it at reduced opacity with a "Pelan berbayar sahaja" note.

### Fields

- `.fld` is a label (14px / 600), then an input or textarea underneath.
- Inputs are white, with a 1px `--line` border and radius 12.
- On focus, inputs get a 2px pink outline.
- The placeholder text is always a real example, e.g. "Contoh: tudung satin, 12 warna, RM19".

### Cards and panels

- **Card / result** `.rc`: white, 1px border, radius 14, padding 12×14.
- **Info row** `.row`: label on the left and value on the right. Put numbers in Geist Mono.
- **Alert** `.alert`: background `#FFF5F7`, border `#F3C4CF`. It has a bold title, one line of help, then two buttons (primary and ghost).
- **Toast**: dark `#1F1B24`, white 14px text, radius 12, above the tabs. It shows for about 1.6s, with one short sentence.
- **Upload drop zone**: 2px dashed border, radius 18, an icon and one line of text.

### AI check card (Semakan AI)

Keep this order:

1. Score ring (64px, Geist Mono number) and a one-line summary.
2. Hook (3 saat pertama) `NN/100`, a 6px bar and one line.
3. A "Cuba hook ini:" box.
4. Apa yang berkesan (green dot), as a list.
5. Baiki yang ini (amber dot), as a list.
6. Risiko larangan dijumpai (pink dot). This is a risk box with the flagged word, the reason, and "Cakap begini:" with the safe wording in green.

Ring and bar colour: green at 75 or more, amber at 50–74, pink-red under 50.

### Plans (Pilih pelan)

- Promo boxes first: launch code (warn soft) and early bird (ok soft).
- Then one card per plan: name, price in pink Plus Jakarta Sans 800, then "/bulan", one line of what you get, and a small "Pilih" button.
- The recommended plan (Starter) gets a pink border.
- Payment methods go in one mute line at the bottom.
- **In the live app, only restyle the plan cards** (look only, via CSS around what `pay.js` renders). Do not change `pay.js`, prices, plan names, promo or early-bird logic, or the checkout flow.

### Screens and flow (live app)

- **+ menu**: full screen, title "Nak buat apa?", X button top right, one row per tool (icon tile, name, one short line, chevron).
- **Slang video**: 3 steps, one at a time, with a pink progress bar, "Langkah N daripada 3", a back arrow from step 2, and a sticky "Seterusnya" button. Step 1 upload + AI check, step 2 country (big cards, one per row, tick on the chosen one), step 3 preview and make. "Pilihan lain" is folded and shows "N dipilih · TikTok". Under "Buat video" a short line says what it uses (free / 1 voice dub / + premium).
- **Result**: toggle "Video asal / Video baru", country tag (mono) on the video, "Simpan ke telefon / kongsi" as the main button, download under it.
- **Tool screens**: "< Alat" back bar on top, then the country card, then a card whose title has the pink icon tile.
- **Account**: name card with a round initial, an "App language" row, then log out, then plans.
- The step logic only shows and hides the existing cards; ids and handlers stay as they are.

## 6. Icons

- Use line icons only, on a 24px grid with stroke width 2 and round caps and joins. No fill.
- Colours:
  - icons on white: `--ink` or `--mute`
  - icons in a tile: `--acc`
  - icons on pink: white
- **Tool tiles**: a 64×64 tile, radius 18, `#FCE8EE` background, with a pink icon. The label sits underneath in 14px / 500.
- Do not use emoji, photos or 3D icons.

## 7. Logo

- In the app header, use `horizontal.svg` at **30px** high. In the mockup the "Ku" in the wordmark is pink `#E0335F` and "Kolab" is ink.
- Use `symbol-pink.svg` for the login hero.
- Use `app-icon.svg` for the favicon and home-screen icon.
- Use `*-white*.svg` only on pink or dark backgrounds.

## 8. Words and languages

- The app has several languages (BM, EN, ID, TH, VI, PT, PH, …). **Every new piece of text must be added in all of them.** Never ship a string in one language only.
- Address the user as "awak/anda" and keep the tone friendly. Use verbs on buttons: "Buat video", "Tulis skrip", "Semak".
- Use the credit names consistently: **alih suara**, **video AI**, **sunting gambar**, **suara premium**.
- Error messages say what happened and what to do next, in one line each, with a "Cuba lagi" button.

## 9. Rules when changing the real app

- **This is UI/UX only.** Never change payments (Stripe, `pay.js`), credits logic, Supabase, login, admin, member data, affiliate or partner URLs, or the WhatsApp top-up link.
- Keep every existing element `id` and JS handler. Restyle around them, and never rename or remove them.
- New features that need a backend must be agreed with Kaarti first. Examples: Betulkan sari kata, the Contoh tab with real videos, and Terbaru with many videos.
- Before pushing, test on a phone-sized screen, in every language, and check that the main buttons still work.
