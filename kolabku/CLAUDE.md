# KolabKu: notes for Claude

Before you change any KolabKu screen, button, colour or text, read `kolabku/design/DESIGN.md` and follow it.

The look has been agreed: light theme, pink `#E0335F`, Plus Jakarta Sans with Geist Mono for numbers, line icons and no emoji. The clickable mockup is `kolabku/design/mockup.html`.

Open items that need Kaarti (subtitle editing, multi-video Recent, tone style, emoji in pay.js, example videos, voice note `notes` for the slang script, Edit photo ignoring notes) are listed in `kolabku/design/FOR-KAARTI.md`. At the start of a session, tell the owner which of them are still open. Do not start one without their OK.

Working on the mockup:

- `kolabku/design/mockup.html` is the finished mockup and the only copy to edit. The old build scripts stayed on the owner's laptop and are not needed: edit this file directly.
- After each change, republish it to the owner's KolabKu mockup artifact (slug `5a8a22d6-c1e0-46c3-85c0-e5035300d991`, shared publicly, title "KolabKu mockup") with `index.html` taken from this file. The owner watches it live, so do not send screenshots; say what changed.
- Mockup changes do not need the owner's OK. Bringing them into `kolabku/app` does, and so does pushing.
- When the app gets new strings, add them to `kolabku/i18n.js` in all 7 languages and raise `i18n.js?v=` in `kolabku/app/index.html`. Each new row in `T` needs a comma after the row before it.
- Reply to the owner in Malay.

Hard rules:

- UI/UX only. Do not touch payments (`pay.js`, Stripe), credits, Supabase, login, admin, member data, affiliate or partner links, or the WhatsApp top-up link.
- Keep every existing `id` and JS handler working.
- Nine text boxes in the app are wrapped in `span.kkMw` with a mic button (`button.kkMi`) after each. Keep the wrapper when you move or restyle them, and do not rely on their parent or sibling elements.
- Before every push, fetch and rebase on `origin/main` first: Kaarti also pushes to `main` (server render work). Check Kaarti's new lines are still there after the rebase.
- Add every new string in all app languages.
- Do not push to `main` (which goes live) until the owner has checked the change.
