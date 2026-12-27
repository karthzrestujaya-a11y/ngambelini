# KolabKu: items waiting for Kaarti

The new design (see `DESIGN.md` and `mockup.html`) is live as a UI-only change. These items are in the mockup but need app logic, server or payment changes. The UI side did not touch them on purpose. Each one needs Kaarti to decide, and then do it or allow it.

Claude: when Kaarti opens this repo, tell them about any item below that is still open. Do not start one without their OK.

## Open

### 1. "Betulkan sari kata" (edit subtitles before making the video): DONE
- Built (Dec 2026) as option (b): in step 3 the user taps a subtitle line and fixes it. The subtitles, the .srt file and the AI voice all use the edited text. When the AI voice is on, the voice for that line is made again on the next "Make video", which uses the normal voice dub credit. An edited line is never shortened automatically.
- Tested in Chrome on desktop and with phone emulation, Malaysia and Indonesia.
- Real second voice: DONE (27 Dec 2026). The server change in `BACKEND-dub-two-voices.md` is live (kolabku function deployment 36, repo `supabase/functions/kolabku/`). When both speakers are the same gender, speaker 2 now gets a second Google voice and the app skips its pitch shift. ElevenLabs (premium) second voices are still empty until voices are picked.

### 2. "Terbaru" with more than one video
- In the mockup: the Recent tab lists several past videos.
- Today: the app keeps only the last upload (`bLast`). The Recent tab shows that one video.
- Needs: a decision on where past videos are stored (on the device or on the server) and for how long. Note the privacy line in the app: "deleted after download, or within 5 hours".
- Partly done (11 Dec 2026, owner asked): edited photos and photo videos are now listed in Recent. They are kept on the phone only (IndexedDB `kolabku-recent`, separate from your `kolabku` DB) for 5 hours, by watching `#eOut` and `#pOut` for a finished result, and each has a Download button. Slang videos still show only the last one (`bLast`).

### 3. Tone style (Santai / Hard-sell / Lucu)
- In the mockup: three style pills before "Buat video".
- Today: there is no tone setting, so the script and the voice have one style only.
- Needs: a prompt or server change.

### 4. Emoji in the Plans card
- The ⭐, 🎉 and 🎁 in the Plans heading and promo boxes come from `pay.js`. The design rule is no emoji, using line icons instead.
- The UI change did not touch `pay.js` because it is payment code. Removing the emoji there is a text-only change if Kaarti is OK with it.

### 5. Example videos (Contoh)
- Syafiqah will generate real example videos with the app and add them. The current examples are `s_XX.mp4` / `s_XX.jpg`.
- Question for Kaarti: are the credits used to make them on Kaarti's account or Syafiqah's?

### 6. Susila chat inside the app
- Live now (10 Dec 2026): a round help button in the KolabKu app opens quick answers and "Ask Susila AI on WhatsApp" (wa.me/60164413310 with a KolabKu message in the app language).
- Kaarti's idea is for Susila to answer inside the app. The repo has no web API for Susila, which only works through WhatsApp. If Kaarti shares a Susila web endpoint, the same panel (`#kkHelpBox`) can become a chat.


### 8. Voice note should change the slang script (`notes` for `localise`)
- Live now (11 Dec 2026, commit 641655e): step 3 has a "Tell us what you want" box (`#kkVn`). The user speaks or types; the browser turns speech into text (Web Speech API, no server).
- Today it only sets things the app already has: video length (`#cutLen`) and female/male voice (`#dubVoice`, ticks `#oDub`). Anything else, like "make it funny" or "say the price RM29", is not used.
- Needs: a `notes` field on the `localise` action so the slang script follows the request. Once it exists, the UI will send the voice note text (`#kkVnT`) in it. This also covers item 3 (tone style).

### 9. Edit photo ignores the user's note
- The app sends `api("photo_edit",{path,style,notes})` with the text from `#eNotes`.
- Example from the owner (11 Dec 2026): style Lifestyle + "Tema stay hydrated" gave a plain lifestyle photo with nothing about water.
- Needs: on the server, make `notes` the main instruction and the style only the background. The UI now asks users to name visible things ("water drops and ice, lemon slices, gym in the back"), which helps but does not fix it.

## Prices (current, 27 Dec 2026)
Stripe (RJD Hub) and Google Play use the same prices. One active Stripe price per product, 7 currencies.

| Plan | MYR | IDR | PHP | THB | VND | BRL | INR |
|---|---|---|---|---|---|---|---|
| Lite (monthly) | 9.95 | 32,000 | 131 | 77 | 59,000 | 13.10 | 77 |
| Starter (monthly) | 18.95 | 68,000 | 248 | 149 | 122,000 | 24.80 | 149 |
| Pro (monthly) | 49.91 | 167,000 | 653 | 347 | 248,000 | 59.90 | 599 |
| Extra AI Video (one-time) | 13.91 | 41,000 | 158 | 95 | 68,000 | 16.70 | 239 |

- Live `kolabku-pay` (repo `supabase/functions/kolabku-pay/`: `index.ts`, `eb.ts`, `reprice.ts`) matches this table; `reprice` resets Stripe to these values.
- Play prices are saved as draft in Play Console (not activated).

## Changed by the owner's request (for Kaarti to know, 10 Dec 2026)

### 7. Landing and app routes (commit a07148f)
- `/kolabku/` now always shows the landing page, returning users too. Kaarti's rule "returning app users go straight to the app" was removed because the owner could not open the landing page.
- Still going to the app as before: `?pilot`, `?paid`, `?pay`, `?code`, login returns (`access_token`, `error=`, `token_hash`, `type`). `?c=MY` etc. (country pages) now opens the landing in that country instead of the app. Any other `?c=` value still goes to the app.
- `/kolabku/app/` before login is now the sign-in card only (Kaarti's Welcome banner kept), with a link back to `/kolabku/`. Login logic is unchanged.
- The XXXX price line now shows the Lite price per country = 20 videos, on both the landing and the app. Check it with Jodifun when the price is final.
- Landing hero: Kaarti's "Welcome / Video goes here" box is hidden (still in the HTML) and replaced by a mosaic of 6 example videos (blender clips + the owner's straightener photo-video `ex_straightener.mp4`). When the Jodifun video is ready, it can replace a tile or bring the box back.

## Changed on 11 Dec 2026 (UI only, for Kaarti to know)

### 10. Video step 3 and text boxes
- "Post to" (TikTok / IG Reels / FB Reels / YT Shorts, `#plat`) moved out of the closed "More options" to just above "Make video" (commit 900a684). Same ids and handler; `S.plat` still sets the hashtags and your file name.
- Voice note box `#kkVn` above "Preview" (commit 641655e). See item 8.
- Mic button inside 9 text boxes (commit 54ebd90): `eNotes`, `pName`, `pNotes`, `sInfo`, `tNiche`, `cTitle`, `rProd`, `rCom`, `plNiche`. Each box is now wrapped in `<span class="kkMw">` with a `button.kkMi` after it. Ids, values and handlers are unchanged, but if your code ever uses the box's `parentNode`, `nextElementSibling` or `previousElementSibling`, it now meets the wrapper or the mic button.
- Speech is turned into text in the browser only (Chrome, Safari). Inside the TikTok or Instagram app it may not work, and the user is told to type.
- Edit photo: new example in `#eNotes` and a tip under it (see item 9).
- `eNotes`, `pNotes` and `sInfo` are now `<textarea class="kkGrow">` (3 lines, grow with the text) instead of `<input type="text">`, because the owner found them too small. Same ids; `.value` works the same.

## Done
- (Move items here with the date and commit when they are finished.)
