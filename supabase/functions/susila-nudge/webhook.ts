// Read replies out of a 360dialog / WhatsApp Cloud API webhook (the 016 line, lawdesk-wa).
// Pure (tested in rules_test.ts). The 016 line forwards each reply to susila-nudge {action:"reply", phone, text}.
// Covers typed text, template quick-reply buttons ("Berhenti", "Kurangkan") and interactive button replies.
export type Incoming = { phone: string; text: string };

export function repliesFrom(payload: unknown): Incoming[] {
  const out: Incoming[] = [];
  const p = payload as { entry?: { changes?: { value?: { messages?: unknown[] } }[] }[]; messages?: unknown[] };
  const lists: unknown[][] = [];
  if (Array.isArray(p?.messages)) lists.push(p.messages); // 360dialog on-premise style
  for (const e of p?.entry || []) for (const c of e?.changes || []) if (Array.isArray(c?.value?.messages)) lists.push(c.value!.messages!);
  for (const list of lists) for (const raw of list) {
    const m = raw as { from?: string; type?: string; text?: { body?: string }; button?: { text?: string; payload?: string };
      interactive?: { button_reply?: { title?: string; id?: string } } };
    const phone = String(m?.from || "").replace(/\D/g, "");
    const text = m?.text?.body ?? m?.button?.text ?? m?.button?.payload ?? m?.interactive?.button_reply?.title ?? m?.interactive?.button_reply?.id ?? "";
    if (phone && text) out.push({ phone, text: String(text).slice(0, 500) });
  }
  return out;
}
