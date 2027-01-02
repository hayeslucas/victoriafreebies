// /api/report  ← the Reuse Partner report page (/report/<code>, report.html + report.js)
// GET  ?list=partners → { partners: [names] } for the public /partners page (was api/partners.js; folded in to stay
//                 under the Hobby plan's 12-function limit). Only Status = Partner AND "OK to name publicly?" ticked.
// GET  ?code=…  → { ok, business } when the code belongs to a current partner (Reuse Partners table, Status = Partner).
// POST          → checks the report and passes it to the Airtable automation "Reuse Partners: log a report"
//                 (AIRTABLE_PARTNER_HOOK), which adds a Campaign Donations row linked to the partner with
//                 Verification = "Needs proof". Reports only count toward partner tiers, and the January bar,
//                 once Lucas sets Verification to Photo received, Partner confirmed or Charity confirmed.
// Works all year: not tied to the January goal. Each partner's link carries a random code; to shut off a leaked
// link, change the Code in Airtable and send the partner the new Report link.
import { createHash } from "node:crypto";
import { today } from "./_campaign.js";
import { looksOdd } from "./give.js";
import { db } from "./_db.js";

const BASE_ID = process.env.AIRTABLE_BASE_ID || "appgw8rdpxxxGmWG3";
const P = { table: "tblBPuW5edK3KlPPs", business: "fldfzhNj1vfR9DpH5" };
// Businesses give in bigger loads than households, so the "hold for a look" limits are higher than the January form's.
export const PARTNER_HOLD = { items: 150, big: 25, perDay: 10, daysBack: 60 };

const clean = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const bad = (msg, code = 400) => Response.json({ ok: false, error: msg }, { status: code, headers: { "Cache-Control": "no-store" } });
const validCode = (c) => /^[a-z0-9-]{6,40}$/.test(c || "");

// The partner with this code, or null. Only Status = Partner counts (Paused partners' links stop working).
async function partner(code) {
  if (!validCode(code)) return null;
  const p = new URLSearchParams({ returnFieldsByFieldId: "true", maxRecords: "1", filterByFormula: `AND({Code} = '${code}', {Status} = 'Partner')` });
  p.append("fields[]", P.business);
  const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${P.table}?${p}`, { headers: { Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}` } });
  if (!r.ok) throw new Error(`Airtable partners: ${r.status} ${await r.text()}`);
  const rec = (await r.json()).records[0];
  return rec ? { id: rec.id, business: (rec.fields || {})[P.business] || "" } : null;
}

async function publicNames() {
  try {
    const p = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100", filterByFormula: "AND({Status} = 'Partner', {OK to name publicly?})" });
    p.append("fields[]", P.business);
    const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${P.table}?${p}`, { headers: { Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}` } });
    if (!r.ok) throw new Error(`Airtable partners: ${r.status} ${await r.text()}`);
    const partners = (await r.json()).records.map((rec) => (rec.fields || {})[P.business]).filter(Boolean).sort((a, b) => a.localeCompare(b, "en"));
    return Response.json({ partners }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
  } catch (e) {
    console.error(e);
    return Response.json({ partners: [], error: "Could not load partners" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  if (q.get("list") === "partners") return publicNames();
  try {
    const p = await partner(q.get("code"));
    if (!p) return bad("This report link isn't active. Please email info@victoriainkind.ca for a new one.", 404);
    return Response.json({ ok: true, business: p.business }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(e);
    return bad("Sorry, this isn't working right now. Please try again later.", 502);
  }
}

export async function POST(req) {
  let b;
  try { b = await req.json(); } catch (e) { return bad("Something went wrong. Please try again."); }
  if (!b || typeof b !== "object") return bad("Something went wrong. Please try again.");
  if (clean(b.website, 200) || (Number(b.ms) > 0 && Number(b.ms) < 2500)) return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });

  let p;
  try { p = await partner(clean(b.code, 40)); } catch (e) { console.error(e); return bad("Sorry, this isn't working right now. Please try again later.", 502); }
  if (!p) return bad("This report link isn't active. Please email info@victoriainkind.ca for a new one.", 404);

  const charity = /^rec[A-Za-z0-9]{14}$/.test(b.org || "") ? b.org : "";
  const other = charity ? "" : clean(b.other, 120);
  const what = clean(b.what, 300);
  const count = (v) => { const x = Math.round(Number(v)); return x > 0 ? x : 0; };
  const small = count(b.small), medium = count(b.medium), big = count(b.big), items = small + medium + big;
  const kind = b.kind === "New" || b.kind === "Used" ? b.kind : "";
  const by = clean(b.by, 80);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || "") ? b.date : "";
  if (!charity && !other) return bad("Please choose the charity, or type its name.");
  if (!what) return bad("Please say what was given.");
  if (items < 1) return bad("Please tap + to count what was given.");
  if (small > 500 || medium > 500 || big > 500) return bad("That's a lot! Please email the details to info@victoriainkind.ca.");
  if (!kind) return bad("Please choose new or used.");
  if (!date) return bad("Please add the date it was given.");
  const now = today();
  if (date > now) return bad("The date can't be in the future.");
  if (!by) return bad("Please add your name.");
  if (b.confirm !== true) return bad("Please tick the box to confirm the items reached the charity.");

  const H = PARTNER_HOLD, why = [];
  if (items > H.items) why.push(`more than ${H.items} items`);
  if (big > H.big) why.push(`more than ${H.big} big things`);
  if (looksOdd(what)) why.push("description looks odd");
  const oldest = new Date(Date.now() - H.daysBack * 864e5).toISOString().slice(0, 10);
  if (date < oldest) why.push(`given more than ${H.daysBack} days ago`);
  // Repeats: keyed by the partner's code (not the device), reusing the January form's table of hashes.
  const d = db();
  if (d) {
    try {
      await d.ready;
      const vid = "p:" + createHash("sha256").update(p.id).digest("hex").slice(0, 14);
      const sig = createHash("sha256").update([charity || other.toLowerCase(), what.toLowerCase(), small, medium, big, date].join("|")).digest("hex").slice(0, 16);
      const [r] = await d.sql`SELECT count(*)::int AS n, count(*) FILTER (WHERE sig = ${sig})::int AS same
        FROM gives WHERE day = ${now}::date AND vid = ${vid}`;
      if (r.same) why.push("same report sent twice today");
      if (r.n >= H.perDay) why.push(`more than ${H.perDay} reports today`);
      await d.sql`INSERT INTO gives (day, vid, sig) VALUES (${now}::date, ${vid}, ${sig})`;
    } catch (e) { console.error(e); }
  }

  const hook = process.env.AIRTABLE_PARTNER_HOOK;
  if (!hook) { console.error("report: AIRTABLE_PARTNER_HOOK is not set"); return bad("Sorry, this isn't working right now. Please try again later.", 503); }
  try {
    const r = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
      what, items, small, medium, big, kind, email: "", business: p.business, partner: p.id, charity, other, date, by, held: why.join("; "),
    }) });
    if (!r.ok) throw new Error(`Airtable hook ${r.status} ${await r.text()}`);
  } catch (e) {
    console.error(e);
    return bad("Sorry, that didn't go through. Please try again in a minute.", 502);
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
