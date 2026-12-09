# KolabKu: notes for Claude

Before you change any KolabKu screen, button, colour or text, read `kolabku/design/DESIGN.md` and follow it.

The look has been agreed: light theme, pink `#E0335F`, Plus Jakarta Sans with Geist Mono for numbers, line icons and no emoji. The clickable mockup is `kolabku/design/mockup.html`.

Open items that need Kaarti (subtitle editing, multi-video Recent, tone style, emoji in pay.js, example videos) are listed in `kolabku/design/FOR-KAARTI.md`. At the start of a session, tell the owner which of them are still open. Do not start one without their OK.

Hard rules:

- UI/UX only. Do not touch payments (`pay.js`, Stripe), credits, Supabase, login, admin, member data, affiliate or partner links, or the WhatsApp top-up link.
- Keep every existing `id` and JS handler working.
- Add every new string in all app languages.
- Do not push to `main` (which goes live) until the owner has checked the change.
