# KolabKu: items waiting for Kaarti

The new design (see `DESIGN.md` and `mockup.html`) is live as a UI-only change. These items are in the mockup but need app logic, server or payment changes. The UI side did not touch them on purpose. Each one needs Kaarti to decide, and then do it or allow it.

Claude: when Kaarti opens this repo, tell them about any item below that is still open. Do not start one without their OK.

## Open

### 1. "Betulkan sari kata" (edit subtitles before making the video)
- In the mockup: step 3 has a "Betulkan sari kata" button. The user taps a subtitle line, fixes a word, and the video uses the fixed text.
- Today: `#subList` is read-only. The text comes from `subsFor(c)` and `S.loc` / `S.syncC` inside the main script.
- Needs a decision: if the AI slang voice is on, the voice is made from the original text on the server, so edited subtitles will no longer match what the voice says. Options are (a) edit the subtitles only and leave the voice as is, (b) remake the voice, which may use a credit, or (c) only allow editing when the AI voice is off.
- UI is ready to add once the logic is decided: an edit button under "Subtitle lines" and lines you can edit.

### 2. "Terbaru" with more than one video
- In the mockup: the Recent tab lists several past videos.
- Today: the app keeps only the last upload (`bLast`). The Recent tab shows that one video.
- Needs: a decision on where past videos are stored (on the device or on the server) and for how long. Note the privacy line in the app: "deleted after download, or within 5 hours".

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


## Changed by the owner's request (for Kaarti to know, 10 Dec 2026)

### 7. Landing and app routes (commit a07148f)
- `/kolabku/` now always shows the landing page, returning users too. Kaarti's rule "returning app users go straight to the app" was removed because the owner could not open the landing page.
- Still going to the app as before: `?pilot`, `?paid`, `?pay`, `?code`, login returns (`access_token`, `error=`, `token_hash`, `type`). `?c=MY` etc. (country pages) now opens the landing in that country instead of the app. Any other `?c=` value still goes to the app.
- `/kolabku/app/` before login is now the sign-in card only (Kaarti's Welcome banner kept), with a link back to `/kolabku/`. Login logic is unchanged.
- The XXXX price line now shows the Lite price per country = 20 videos, on both the landing and the app. Check it with Jodifun when the price is final.
- Landing hero: Kaarti's "Welcome / Video goes here" box is hidden (still in the HTML) and replaced by a mosaic of 6 example videos (blender clips + the owner's straightener photo-video `ex_straightener.mp4`). When the Jodifun video is ready, it can replace a tile or bring the box back.

## Done
- (Move items here with the date and commit when they are finished.)
