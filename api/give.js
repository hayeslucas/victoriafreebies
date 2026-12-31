// POST /api/give  ← the "Count your donation" page (i-passed-it-on.html)
// Checks the report and passes it to the Airtable automation "Kind January: log a report" (AIRTABLE_GIVE_HOOK),
// which adds a Campaign Donations row with Counted ticked. Nothing is sent back except ok or an error message,
// and no report is ever shown on the site: only the totals in /api/campaign.
import { status } from "./_campaign.js";

const clean = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const bad = (msg, code = 400) => Response.json({ ok: false, error: msg }, { status: code, headers: { "Cache-Control": "no-store" } });

export async function POST(req) {
  if (status() !== "live") return bad("Kind January isn't running right now.", 409);
  let b;
  try { b = await req.json(); } catch (e) { return bad("Something went wrong. Please try again."); }
  if (!b || typeof b !== "object") return bad("Something went wrong. Please try again.");
  // Bots: a hidden field people never see, and a form sent faster than anyone could fill it in. Pretend it worked.
  if (clean(b.website, 200) || (Number(b.ms) > 0 && Number(b.ms) < 2500)) return Response.json({ ok: true });

  const charity = /^rec[A-Za-z0-9]{14}$/.test(b.org || "") ? b.org : "";
  const other = charity ? "" : clean(b.other, 120);
  const what = clean(b.what, 300);
  const items = Math.round(Number(b.items));
  const kind = b.kind === "New" || b.kind === "Used" ? b.kind : "";
  const email = clean(b.email, 200);
  if (!charity && !other) return bad("Please choose the charity, or type its name.");
  if (!what) return bad("Please say what you gave.");
  if (!(items >= 1 && items <= 100)) return bad("Please enter how many items, from 1 to 100.");
  if (!kind) return bad("Please choose new or used.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("That email address doesn't look right. It's optional, so you can leave it blank.");

  const hook = process.env.AIRTABLE_GIVE_HOOK;
  if (!hook) { console.error("give: AIRTABLE_GIVE_HOOK is not set"); return bad("Sorry, this isn't working right now. Please try again later.", 503); }
  try {
    const r = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ what, items, kind, email, charity, other }) });
    if (!r.ok) throw new Error(`Airtable hook ${r.status} ${await r.text()}`);
  } catch (e) {
    console.error(e);
    return bad("Sorry, that didn't go through. Please try again in a minute.", 502);
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
