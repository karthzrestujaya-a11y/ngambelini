// kolabku-docs v2 (20 Dec 2026). Kaarti: "we need a proper document to apply. this looks so simple."
// Business proposal now follows the usual agency structure (TEKUN / AIM / MITRA style): cover, contents, executive summary,
// owner profile, business background, products, market & competitors, SWOT, marketing, operations, organisation,
// financial plan (capital breakdown, 12-month profit and cash flow, break-even), funding & repayment, attachments list, declaration.
// Facts come only from the user's answers. ALL numbers are computed here in code, never by the AI.
// Never makes official papers (MyKad, SSM, bank statements, licences, confirmation letters).
// Secrets: GEMINI_API_KEY. Table: kk_docs. Deploy with Verify JWT OFF (login checked here).
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const KINDS = ["profile", "plan", "sales", "letter"] as const;
type Kind = typeof KINDS[number];
const MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-3.8-flash"];
const FIELDS = ["owner", "business", "form", "ssm", "sells", "since", "where", "area", "premises", "customers", "competitors", "marketing",
  "experience", "staff", "suppliers", "assets", "sales", "costs", "amount", "use", "plan", "instalment", "programme", "contact", "docs"];
type A = Record<string, string>;

function clean(a: Record<string, unknown>): A {
  const o: A = {};
  for (const k of FIELDS) o[k] = String(a?.[k] ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 600);
  return o;
}
function num(s: string): number | null {
  const m = String(s || "").replace(/,/g, "").match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}
const n0 = (n: number) => Math.round(n).toLocaleString("en-MY");
const rm = (n: number) => "RM " + n0(n);
const pct = (n: number) => (Math.round(n * 10) / 10).toFixed(1) + "%";

const L = {
  ms: {
    fill: "[isi sendiri]", none: "Tiada (IC sahaja)",
    tPlan: "Kertas Cadangan Perniagaan", tProfile: "Profil Syarikat", tSales: "Ringkasan Jualan dan Aliran Tunai", tLetter: "Surat Permohonan",
    prepFor: "Dikemukakan kepada", prepBy: "Disediakan oleh", contents: "Kandungan",
    sExec: "Ringkasan Eksekutif", sOwner: "Profil Pemilik", sInfo: "Latar Belakang Perniagaan", sProd: "Produk dan Perkhidmatan",
    sMkt: "Analisis Pasaran dan Pesaing", sSwot: "Analisis SWOT", sMktg: "Pelan Pemasaran", sOps: "Pelan Operasi", sOrg: "Pelan Organisasi",
    sFin: "Pelan Kewangan", sFund: "Keperluan Pembiayaan dan Pecahan Modal", sImpact: "Jangkaan Kesan Kepada Perniagaan", sRepay: "Pelan Bayaran Balik",
    sAttach: "Senarai Lampiran", sAbout: "Tentang Kami", sContact: "Hubungi Kami", sMonthly: "Ringkasan Kewangan Bulanan", sProj: "Unjuran 12 Bulan", sNotes: "Nota",
    finNow: "Prestasi semasa (purata sebulan)", finPL: "Unjuran untung rugi dan aliran tunai 12 bulan", finBE: "Analisis pulang modal",
    kOwner: "Nama pemilik", kBiz: "Nama perniagaan", kForm: "Jenis perniagaan", kSsm: "No. pendaftaran SSM", kSince: "Mula beroperasi",
    kArea: "Lokasi", kPrem: "Premis", kWhere: "Saluran jualan", kStaff: "Bilangan pekerja (selain pemilik)", kContact: "Telefon / e-mel", kProg: "Program / agensi",
    item: "Perkara", value: "Butiran", rmCol: "RM", share: "%", total: "Jumlah",
    fSales: "Purata jualan sebulan", fCosts: "Purata kos operasi sebulan", fNet: "Untung bersih sebulan", fMargin: "Margin untung bersih",
    fYSales: "Anggaran jualan setahun", fYNet: "Anggaran untung bersih setahun",
    month: "Bulan", sales: "Jualan", costs: "Kos", inst: "Ansuran", net: "Baki bersih", cum: "Kumulatif",
    projNote: "Unjuran ini menggunakan purata angka sebenar pemilik bagi setiap bulan, tanpa andaian pertumbuhan. Ansuran adalah anggaran yang dimasukkan oleh pemilik.",
    beText: (m: string) => `Pada kadar untung bersih semasa, jumlah untung yang terkumpul menyamai jumlah pembiayaan dalam anggaran ${m} bulan, sebelum mengambil kira sebarang peningkatan jualan.`,
    repayText: (i: string, n: string, b: string) => `Ansuran bulanan yang dirancang ialah ${i}. Selepas ansuran, baki untung bersih sebulan dianggarkan ${b}, iaitu ansuran menggunakan ${n} daripada untung bersih semasa.`,
    gap: "Baki belum diperincikan",
    swS: "Kekuatan", swW: "Kelemahan", swO: "Peluang", swT: "Ancaman",
    attach: ["Salinan MyKad pemohon (depan dan belakang)", "Sijil pendaftaran SSM atau lesen perniagaan (jika ada)", "Penyata bank 3 hingga 6 bulan terkini",
      "Gambar premis / aktiviti perniagaan", "Sebut harga atau invois bagi peralatan yang akan dibeli", "Bukti jualan (resit, penyata platform dalam talian, buku rekod)", "Borang permohonan rasmi agensi"],
    docs: { ic: "Salinan MyKad pemohon (depan dan belakang)", ssm: "Sijil pendaftaran SSM / Borang D / e-Info SSM", lic: "Lesen perniagaan PBT",
      bank: "Penyata bank", rent: "Perjanjian sewa premis / surat kebenaran pemilik premis", util: "Bil utiliti premis (elektrik / air)",
      photo: "Gambar premis dan aktiviti perniagaan", quote: "Sebut harga peralatan yang akan dibeli", salesp: "Bukti jualan (resit, penyata platform dalam talian, buku rekod)",
      profile: "Profil syarikat", salesrec: "Ringkasan jualan dan aliran tunai", form: "Borang permohonan rasmi agensi (lengkap dan ditandatangani)" },
    attachNote: "Semak senarai rasmi agensi kerana keperluan berbeza mengikut program.",
    declH: "Pengakuan", decl: "Saya mengesahkan bahawa semua maklumat dalam kertas cadangan ini adalah benar dan tepat. Saya faham bahawa keputusan permohonan adalah hak agensi sepenuhnya.",
    sign: "Tandatangan", name: "Nama", dateLine: "Tarikh", staffUnit: "orang", months: "bulan",
  },
  en: {
    fill: "[fill in]", none: "None (IC only)",
    tPlan: "Business Proposal", tProfile: "Company Profile", tSales: "Sales and Cash-Flow Summary", tLetter: "Application Letter",
    prepFor: "Submitted to", prepBy: "Prepared by", contents: "Contents",
    sExec: "Executive Summary", sOwner: "Owner Profile", sInfo: "Business Background", sProd: "Products and Services",
    sMkt: "Market and Competitor Analysis", sSwot: "SWOT Analysis", sMktg: "Marketing Plan", sOps: "Operations Plan", sOrg: "Organisation Plan",
    sFin: "Financial Plan", sFund: "Funding Requirement and Use of Funds", sImpact: "Expected Impact on the Business", sRepay: "Repayment Plan",
    sAttach: "List of Attachments", sAbout: "About Us", sContact: "Contact Us", sMonthly: "Monthly Financial Summary", sProj: "12-Month Projection", sNotes: "Notes",
    finNow: "Current performance (monthly average)", finPL: "12-month profit and cash-flow projection", finBE: "Payback analysis",
    kOwner: "Owner", kBiz: "Business name", kForm: "Business type", kSsm: "SSM registration no.", kSince: "In business since",
    kArea: "Location", kPrem: "Premises", kWhere: "Sales channels", kStaff: "Staff (besides owner)", kContact: "Phone / email", kProg: "Programme / agency",
    item: "Item", value: "Details", rmCol: "RM", share: "%", total: "Total",
    fSales: "Average monthly sales", fCosts: "Average monthly operating costs", fNet: "Monthly net profit", fMargin: "Net profit margin",
    fYSales: "Estimated yearly sales", fYNet: "Estimated yearly net profit",
    month: "Month", sales: "Sales", costs: "Costs", inst: "Instalment", net: "Net balance", cum: "Cumulative",
    projNote: "This projection repeats the owner's actual average monthly figures, with no growth assumed. The instalment is the owner's own estimate.",
    beText: (m: string) => `At the current net profit, accumulated profit equals the funding amount in about ${m} months, before any increase in sales.`,
    repayText: (i: string, n: string, b: string) => `The planned monthly instalment is ${i}. After the instalment, the monthly net balance is about ${b}; the instalment uses ${n} of current net profit.`,
    gap: "Balance not yet itemised",
    swS: "Strengths", swW: "Weaknesses", swO: "Opportunities", swT: "Threats",
    attach: ["Copy of applicant's MyKad (front and back)", "SSM registration certificate or business licence (if any)", "Latest 3 to 6 months bank statements",
      "Photos of premises / business activity", "Quotation or invoice for equipment to be bought", "Proof of sales (receipts, online platform statements, record book)", "Agency's official application form"],
    docs: { ic: "Copy of applicant's MyKad (front and back)", ssm: "SSM registration certificate / Form D / SSM e-Info", lic: "Council (PBT) business licence",
      bank: "Bank statements", rent: "Premises tenancy agreement / premises owner's permission letter", util: "Premises utility bill (electricity / water)",
      photo: "Photos of premises and business activity", quote: "Quotation for equipment to be bought", salesp: "Proof of sales (receipts, online platform statements, record book)",
      profile: "Company profile", salesrec: "Sales and cash-flow summary", form: "Agency's official application form (completed and signed)" },
    attachNote: "Check the agency's official list, as requirements differ by programme.",
    declH: "Declaration", decl: "I confirm that all information in this proposal is true and correct. I understand that the decision on this application rests entirely with the agency.",
    sign: "Signature", name: "Name", dateLine: "Date", staffUnit: "", months: "months",
  },
};

// ---------- AI text (no numbers) ----------
const ASK: Record<Kind, string> = {
  plan: `{
"summary": [3 short paragraphs: the business and owner; current position; the amount requested, what for and the expected benefit],
"owner": [1-2 paragraphs from the owner's experience; if not given write a short neutral line and "[isi sendiri]"/"[fill in]"],
"background": [1-2 paragraphs: history, location, premises, how it started],
"products": [1-2 paragraphs],
"market": [2 paragraphs: target customers and demand; competitors and how this business is different],
"swot": {"s": [2-4 short points], "w": [2-3], "o": [2-4], "t": [2-3]} (each point a short phrase, only reasonable from the facts),
"marketing": [1-2 paragraphs: channels, promotion, pricing approach, based on the facts],
"operations": [1-2 paragraphs: daily operations, suppliers, equipment, premises],
"organisation": [1 paragraph: owner's role and staff],
"finance": [1 short paragraph commenting on current performance, no new numbers],
"purpose": [1 paragraph on why the funding is needed now],
"funds": [{"item": string, "rm": number}] (ONLY the items and RM amounts the owner wrote in 'use'; [] if none),
"impact": [2 paragraphs: expected improvement in plain terms, careful, no promised numbers],
"repayment": [1 paragraph on how repayment will be managed from business income, only if it is financing/loan; else []]
}`,
  profile: `{"about": [2 short paragraphs], "products": [1-2 paragraphs], "market": [1-2 paragraphs], "contact": [1 short sentence inviting contact]}`,
  sales: `{"notes": [1-2 short paragraphs explaining where sales come from and what the costs cover, no new numbers]}`,
  letter: `{"subject": string (short subject line in capitals), "paragraphs": [4 paragraphs: introduce the owner and business; current performance in words; what is applied for and why; closing request]}`,
};

function prompt(kind: Kind, a: A, lang: string) {
  const Lng = lang === "en" ? "English" : "Bahasa Melayu (Malaysia, formal, as used in agency applications)";
  const doc = kind === "plan" ? "business proposal (kertas cadangan perniagaan) for a Malaysian grant / micro-financing application such as TEKUN, AIM, MITRA or SME Corp"
    : kind === "profile" ? "company profile" : kind === "sales" ? "sales and cash-flow summary" : "application cover letter to the agency";
  return `You write the text parts of a ${doc}.
Write in ${Lng}. Professional, clear and persuasive but honest, like a business consultant. Full sentences. No emoji, no markdown, no bullet symbols inside strings.
Use ONLY the facts below. Never invent names, figures, dates, customers, awards, certifications, partners, suppliers or registrations. Do not write any numbers except those given in the facts. The system adds all tables and calculations.
If something is missing, write around it, or use "${lang === "en" ? "[fill in]" : "[isi sendiri]"}" where the owner must add it.
Check spelling and grammar carefully (standard Dewan Bahasa Malay, or British English). Write numbers with thousand separators, e.g. RM6,500.
Do not mention KolabKu, AI or how this was written.
Return JSON only, exactly this shape: ${ASK[kind]}

FACTS FROM THE OWNER:
Owner: ${a.owner || "-"}
Owner's experience / background: ${a.experience || "-"}
Business name: ${a.business || "-"}
Business type: ${a.form || "-"}
What they sell: ${a.sells || "-"}
In business since: ${a.since || "-"}
Location: ${a.area || "-"}
Premises: ${a.premises || "-"}
Where they sell: ${a.where || "-"}
Customers: ${a.customers || "-"}
Competitors: ${a.competitors || "-"}
How they promote: ${a.marketing || "-"}
Suppliers: ${a.suppliers || "-"}
Existing equipment / assets: ${a.assets || "-"}
Staff besides owner: ${a.staff || "-"}
Average monthly sales (RM): ${a.sales || "-"}
Average monthly costs (RM): ${a.costs || "-"}
Amount needed (RM): ${a.amount || "-"}
What the money is for: ${a.use || "-"}
How it will help the business: ${a.plan || "-"}
Programme / agency: ${a.programme || "-"}`;
}

async function gemini(text: string): Promise<any> {
  const key = Deno.env.get("GEMINI_API_KEY") || "";
  if (!key) throw new Error("AI not set up.");
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(50000),
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text }] }], generationConfig: { temperature: 0.35, responseMimeType: "application/json" } }),
      });
      if (!r.ok) { console.warn("gemini", model, r.status); continue; }
      const j: any = await r.json();
      const out = (j?.candidates?.[0]?.content?.parts ?? []).map((p: any) => (p.thought ? "" : p.text || "")).join("");
      let d: any = null;
      try { d = JSON.parse(out); } catch { const m = out.match(/\{[\s\S]*\}/); if (m) try { d = JSON.parse(m[0]); } catch { /* next */ } }
      if (d && typeof d === "object" && !Array.isArray(d)) return d;
    } catch (e) { console.warn("gemini", model, String(e).slice(0, 100)); }
  }
  throw new Error("Could not make the document. Please try again.");
}
const paras = (v: any, max = 6) => (Array.isArray(v) ? v : v ? [v] : []).map((x: any) => String(x).slice(0, 1600)).filter(Boolean).slice(0, max);

// ---------- assemble (all numbers here) ----------
function formTxt(v: string, lang: string) {
  if (/ic only|ic sahaja/i.test(v)) return lang === "en" ? "IC only (not registered with SSM)" : "IC sahaja (belum daftar SSM)";
  if (/sole|milikan/i.test(v)) return lang === "en" ? "Sole proprietorship / partnership (SSM)" : "Milikan tunggal / perkongsian (SSM)";
  if (/sdn/i.test(v)) return "Sdn Bhd";
  return v || L[lang === "en" ? "en" : "ms"].fill;
}
function build(kind: Kind, a: A, lang: "ms" | "en", ai: any) {
  const t = L[lang];
  const f = (v: string) => v || t.fill;
  const isIC = /ic only|ic sahaja/i.test(a.form);
  const S = num(a.sales), C = num(a.costs), AMT = num(a.amount), INS = num(a.instalment);
  const today = new Date().toLocaleDateString(lang === "en" ? "en-GB" : "ms-MY", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
  const sections: any[] = [];
  const add = (h: string, s: any = {}) => sections.push({ h, p: s.p || [], table: s.table, note: s.note, swot: s.swot, sub: s.sub, list: s.list });

  const info: string[][] = [[t.item, t.value],
    [t.kOwner, f(a.owner)], [t.kBiz, f(a.business)], [t.kForm, formTxt(a.form, lang)], [t.kSsm, isIC ? t.none : f(a.ssm)],
    [t.kSince, f(a.since)], [t.kArea, f(a.area)], [t.kPrem, f(a.premises)], [t.kWhere, f(a.where)],
    [t.kStaff, a.staff ? `${a.staff} ${t.staffUnit}`.trim() : t.fill], [t.kContact, f(a.contact)]];
  if (kind === "plan" && a.programme) info.push([t.kProg, a.programme]);

  let finNow: string[][] | undefined;
  const N = S != null && C != null ? S - C : null;
  if (S != null && C != null && N != null) {
    finNow = [[t.item, t.rmCol], [t.fSales, n0(S)], [t.fCosts, n0(C)], [t.fNet, n0(N)],
      [t.fMargin, S > 0 ? pct((N / S) * 100) : "-"], [t.fYSales, n0(S * 12)], [t.fYNet, n0(N * 12)]];
  }
  const proj = (withIns: boolean) => {
    if (S == null || C == null) return undefined;
    const head = withIns ? [t.month, t.sales, t.costs, t.inst, t.net, t.cum] : [t.month, t.sales, t.costs, t.net, t.cum];
    const rows: string[][] = [head]; let cum = 0;
    for (let i = 1; i <= 12; i++) {
      const net = S - C - (withIns ? INS || 0 : 0); cum += net;
      rows.push(withIns ? [String(i), n0(S), n0(C), n0(INS || 0), n0(net), n0(cum)] : [String(i), n0(S), n0(C), n0(net), n0(cum)]);
    }
    const tot = withIns ? [t.total, n0(S * 12), n0(C * 12), n0((INS || 0) * 12), n0((S - C - (INS || 0)) * 12), ""] : [t.total, n0(S * 12), n0(C * 12), n0((S - C) * 12), ""];
    rows.push(tot);
    return rows;
  };

  if (kind === "plan") {
    add(t.sExec, { p: paras(ai.summary) });
    add(t.sOwner, { p: paras(ai.owner) });
    add(t.sInfo, { p: paras(ai.background), table: info });
    add(t.sProd, { p: paras(ai.products) });
    add(t.sMkt, { p: paras(ai.market) });
    const sw = ai.swot || {};
    const li = (v: any) => (Array.isArray(v) ? v : []).map((x: any) => String(x).slice(0, 200)).filter(Boolean).slice(0, 5);
    add(t.sSwot, { swot: [[t.swS, li(sw.s)], [t.swW, li(sw.w)], [t.swO, li(sw.o)], [t.swT, li(sw.t)]] });
    add(t.sMktg, { p: paras(ai.marketing) });
    add(t.sOps, { p: paras(ai.operations) });
    add(t.sOrg, { p: paras(ai.organisation) });
    // Financial plan
    const sub: any[] = [];
    sub.push({ h: t.finNow, p: finNow ? paras(ai.finance, 2) : [t.fill], table: finNow });
    const pl = proj(!!INS);
    if (pl) sub.push({ h: t.finPL, table: pl, note: t.projNote });
    if (AMT && N && N > 0) sub.push({ h: t.finBE, p: [t.beText(String(Math.ceil(AMT / N)))] });
    add(t.sFin, { sub });
    // Funding
    const items = (Array.isArray(ai.funds) ? ai.funds : []).map((x: any) => ({ item: String(x?.item || "").slice(0, 120), rm: Number(x?.rm) || 0 })).filter((x: any) => x.item && x.rm > 0).slice(0, 15);
    let ft: string[][] | undefined;
    if (items.length) {
      const sum = items.reduce((s: number, x: any) => s + x.rm, 0);
      if (AMT && AMT > sum) items.push({ item: t.gap, rm: AMT - sum });
      const tot = Math.max(sum, AMT || 0);
      ft = [[t.item, t.rmCol, t.share], ...items.map((x: any) => [x.item, n0(x.rm), pct((x.rm / tot) * 100)]), [t.total, n0(tot), "100.0%"]];
    } else if (AMT) {
      ft = [[t.item, t.rmCol, t.share], [f(a.use), n0(AMT), "100.0%"], [t.total, n0(AMT), "100.0%"]];
    }
    add(t.sFund, { p: paras(ai.purpose), table: ft });
    add(t.sImpact, { p: paras(ai.impact) });
    const rp = paras(ai.repayment);
    if (rp.length || INS) {
      const extra = INS && N != null ? [t.repayText(rm(INS), N > 0 ? pct((INS / N) * 100) : "-", rm(N - INS))] : [];
      add(t.sRepay, { p: [...rp, ...extra] });
    }
    const dsel = String(a.docs || "").trim();
    let att: string[] = t.attach;
    if (dsel) {
      att = [];
      for (const x of dsel.split("|")) {
        const i = x.indexOf("="), k = i < 0 ? x : x.slice(0, i), v = i < 0 ? "" : x.slice(i + 1).trim();
        const lab = (t.docs as any)[k];
        if (lab && typeof lab === "string") att.push(v ? `${lab} (${v})` : lab);
      }
    }
    if (att.length) add(t.sAttach, { list: att, note: t.attachNote });
  } else if (kind === "profile") {
    add(t.sAbout, { p: paras(ai.about) });
    add(t.sInfo, { table: info });
    add(t.sProd, { p: paras(ai.products) });
    add(t.sMkt, { p: paras(ai.market) });
    add(t.sContact, { p: [...paras(ai.contact), `${t.kContact}: ${f(a.contact)}`] });
  } else if (kind === "sales") {
    add(t.sInfo, { table: info.slice(0, 8) });
    add(t.sMonthly, { p: finNow ? [] : [t.fill], table: finNow });
    const pl = proj(!!INS);
    if (pl) add(t.sProj, { table: pl, note: t.projNote });
    add(t.sNotes, { p: paras(ai.notes) });
  }

  const titles: Record<Kind, string> = { plan: t.tPlan, profile: t.tProfile, sales: t.tSales, letter: t.tLetter };
  const doc: any = { v: 2, kind, lang, title: titles[kind], business: a.business || "", owner: a.owner || "", contact: a.contact || "", area: a.area || "", date: today, sections };
  if (kind === "plan") {
    doc.cover = { to: a.programme ? `${t.prepFor}: ${a.programme}` : "", by: `${t.prepBy}: ${a.owner || t.fill}` };
    doc.contentsH = t.contents;
  }
  if (kind === "letter") {
    doc.letter = {
      from: [a.owner, a.business, a.area, a.contact].filter(Boolean),
      to: [lang === "en" ? "The Manager" : "Pengurus", a.programme || t.fill],
      greet: lang === "en" ? "Dear Sir / Madam," : "Tuan / Puan,",
      subject: String(ai.subject || (lang === "en" ? "APPLICATION FOR BUSINESS FUNDING" : "PERMOHONAN BANTUAN PERNIAGAAN")).slice(0, 200),
      body: paras(ai.paragraphs),
      close: lang === "en" ? "Yours faithfully," : "Yang benar,",
      name: a.owner || t.fill,
    };
  } else if (kind !== "profile") {
    doc.decl = { h: t.declH, text: t.decl, sign: t.sign, name: t.name, nameVal: a.owner || "", date: t.dateLine };
  }
  return doc;
}

// Preview before paying (20 Dec 2026, Kaarti: "let them fill up and show some information only, if they satisfied they can pay us"; chose "Cover + summary, rest blurred").
// The full plan stays on the server; only the cover, contents and first section are sent until it is unlocked.
function preview(doc: any) {
  if (!doc || !Array.isArray(doc.sections)) return doc;
  return { ...doc, locked: true, sections: doc.sections.map((sec: any, i: number) => i === 0 ? sec : { h: sec.h, locked: true, n: (sec.sub || []).length + 2, p: [] }) };
}

async function rights(sb: any, uid: string) {
  const [{ count: bought }, { count: usedPaid }, { count: freeUsed }] = await Promise.all([
    sb.from("kk_payments").select("ref", { count: "exact", head: true }).eq("user_id", uid).eq("plan", "doc"),
    sb.from("kk_docs").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("paid", true),
    sb.from("kk_docs").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("kind", "profile").eq("paid", false).eq("locked", false),
  ]);
  return { paidLeft: Math.max(0, (bought || 0) - (usedPaid || 0)), freeProfile: (freeUsed || 0) === 0 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
    const sb = admin();
    const { data: ud } = await sb.auth.getUser(token);
    const user = ud?.user;
    if (!user) return json({ ok: false, error: "Please log in first." }, 401);
    const b = await req.json().catch(() => ({}));

    if (b.action === "status") {
      const cut = new Date(Date.now() - 90 * 86400000).toISOString();
      // Privacy: clear document text after 90 days (row kept so free/paid counts stay correct).
      await sb.from("kk_docs").update({ content: {}, title: "" }).lt("created_at", cut).neq("title", "");
      const r = await rights(sb, user.id);
      const { data } = await sb.from("kk_docs").select("id, kind, title, content, lang, created_at, locked").eq("user_id", user.id).gte("created_at", cut).order("created_at", { ascending: false }).limit(20);
      return json({ ok: true, ...r, docs: (data || []).map((d: any) => d.locked ? { ...d, content: preview(d.content) } : d) });
    }

    if (b.action === "unlock") {
      const id = String(b.id || "").slice(0, 60);
      const { data: d } = await sb.from("kk_docs").select("id, content, locked").eq("id", id).eq("user_id", user.id).maybeSingle();
      if (!d) return json({ ok: false, error: "Document not found." }, 404);
      if (!d.locked) return json({ ok: true, doc: d.content });
      const r = await rights(sb, user.id);
      if (r.paidLeft < 1) return json({ ok: false, need_pay: true, error: "This document costs RM5." }, 402);
      const { error } = await sb.from("kk_docs").update({ paid: true, locked: false }).eq("id", id).eq("user_id", user.id).eq("locked", true);
      if (error) throw new Error("Could not unlock the document.");
      return json({ ok: true, doc: d.content });
    }

    if (b.action === "make") {
      const kind = String(b.kind || "") as Kind;
      if (!KINDS.includes(kind)) return json({ ok: false, error: "Unknown document." }, 400);
      const lang = b.lang === "en" ? "en" : "ms";
      const a = clean(b.answers || {});
      if (b.confirm !== true) return json({ ok: false, error: b.lang === "en" ? "Please tick to confirm the information is true." : "Sila tanda untuk mengesahkan maklumat adalah benar." }, 400);
      if (!a.owner || !a.business || !a.sells) return json({ ok: false, error: "Please fill in your name, business name and what you sell." }, 400);
      const since = new Date(Date.now() - 86400000).toISOString();
      const { count: today } = await sb.from("kk_docs").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
      if ((today || 0) >= 10) return json({ ok: false, error: "Daily limit reached. Please try tomorrow." }, 429);
      const r = await rights(sb, user.id);
      const free = kind === "profile" && r.freeProfile;
      // Business plan with no credit: make it anyway as a locked preview (max 3 previews a day).
      const asPreview = !free && r.paidLeft < 1 && kind === "plan";
      if (!free && r.paidLeft < 1 && !asPreview) return json({ ok: false, need_pay: true, error: "This document costs RM5." }, 402);
      if (asPreview) {
        const { count: pv } = await sb.from("kk_docs").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("locked", true).gte("created_at", since);
        if ((pv || 0) >= 3) return json({ ok: false, error: lang === "en" ? "Limit of 3 free previews a day. Please try tomorrow." : "Had 3 pratonton percuma sehari. Sila cuba esok." }, 429);
      }
      const ai = await gemini(prompt(kind, a, lang));
      const doc = build(kind, a, lang, ai);
      const title = `${doc.title} – ${a.business}`.slice(0, 160);
      const { data, error } = await sb.from("kk_docs").insert({ user_id: user.id, kind, title, content: doc, paid: !free && !asPreview, locked: asPreview, lang }).select("id, created_at").single();
      if (error) throw new Error("Could not save the document.");
      return json({ ok: true, id: data.id, free, locked: asPreview, doc: asPreview ? preview(doc) : doc });
    }

    return json({ ok: false, error: "Unknown action." }, 400);
  } catch (e) {
    return json({ ok: false, error: String((e as Error).message || e) }, 500);
  }
});
