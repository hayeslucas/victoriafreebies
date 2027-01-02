// POST /api/give  ← the "Count your donation" page (i-passed-it-on.html)
// Checks the report and passes it to the Airtable automation "Kind January: log a report" (AIRTABLE_GIVE_HOOK),
// which adds a Campaign Donations row. Normal reports are counted straight away. Unusual ones are held: they
// arrive with Counted unticked and "Held because" filled in, for Lucas to approve (tick Counted) or delete.
// The person always sees the same thank-you. Nothing is sent back except ok or an error message, and no report
// is ever shown on the site: only the totals in /api/campaign.
import { createHash } from "node:crypto";
import { CAMPAIGN, status, today } from "./_campaign.js";
import { db } from "./_db.js";

const clean = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const bad = (msg, code = 400) => Response.json({ ok: false, error: msg }, { status: code, headers: { "Cache-Control": "no-store" } });
const ok = () => Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });

// Text that doesn't read like a description of things: too short, no vowels, one key held down, or a link.
export function looksOdd(what) {
  const letters = what.replace(/[^a-z]/gi, "");
  return letters.length < 3 || !/[aeiouy]/i.test(letters) || /(.)\1{4,}/.test(what) || /https?:|www\.|\.(com|net|ru|xyz)\b/i.test(what);
}

export async function POST(req) {
  if (status() !== "live") return bad("The January goal isn't running right now.", 409);
  let b;
  try { b = await req.json(); } catch (e) { return bad("Something went wrong. Please try again."); }
  if (!b || typeof b !== "object") return bad("Something went wrong. Please try again.");
  // Bots: a hidden field people never see, and a form sent faster than anyone could fill it in. Pretend it worked.
  if (clean(b.website, 200) || (Number(b.ms) > 0 && Number(b.ms) < 2500)) return ok();

  const charity = /^rec[A-Za-z0-9]{14}$/.test(b.org || "") ? b.org : "";
  const other = charity ? "" : clean(b.other, 120);
  const what = clean(b.what, 300);
  const count = (v) => { const x = Math.round(Number(v)); return x > 0 ? x : 0; };
  const small = count(b.small), medium = count(b.medium), big = count(b.big), items = small + medium + big;
  const kind = b.kind === "New" || b.kind === "Used" ? b.kind : "";
  const email = clean(b.email, 200);
  const business = clean(b.business, 120);
  if (!charity && !other) return bad("Please choose the charity, or type its name.");
  if (!what) return bad("Please say what you gave.");
  if (items < 1) return bad("Please tap + to count what you gave.");
  if (small > 200 || medium > 200 || big > 200) return bad("That's a lot! For more than 200 of one size, please email hello@victoriainkind.ca.");
  if (!kind) return bad("Please choose new or used.");
  if (business && !email) return bad("Please add an email so we can reach your business.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("That email address doesn't look right. It's optional, so you can leave it blank.");

  // Hold anything unusual for a look instead of counting it straight away.
  const H = CAMPAIGN.hold, why = [];
  if (items > H.items) why.push(`more than ${H.items} items`);
  if (big > H.big) why.push(`more than ${H.big} big things`);
  if (looksOdd(what)) why.push("description looks odd");
  // Repeats from one device: same daily code as the visit count (api/_log-pv.js), never the IP address itself.
  const d = db();
  if (d) {
    try {
      await d.ready;
      const day = today(), ua = req.headers.get("user-agent") || "";
      const ip = (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "").split(",")[0].trim();
      const salt = process.env.PV_SALT || process.env.CRON_SECRET || "victoriainkind";
      const vid = createHash("sha256").update([salt, day, ip, ua].join("|")).digest("hex").slice(0, 16);
      const sig = createHash("sha256").update([charity || other.toLowerCase(), what.toLowerCase(), small, medium, big].join("|")).digest("hex").slice(0, 16);
      const [r] = await d.sql`SELECT count(*)::int AS n, count(*) FILTER (WHERE sig = ${sig} AND at > now() - interval '1 hour')::int AS same
        FROM gives WHERE day = ${day}::date AND vid = ${vid}`;
      if (r.same) why.push("same report sent twice within an hour");
      if (r.n >= H.perDay) why.push(`more than ${H.perDay} reports today from one device`);
      await d.sql`INSERT INTO gives (day, vid, sig) VALUES (${day}::date, ${vid}, ${sig})`;
    } catch (e) { console.error(e); /* the checks are a nicety; the report still goes through */ }
  }

  const hook = process.env.AIRTABLE_GIVE_HOOK;
  if (!hook) { console.error("give: AIRTABLE_GIVE_HOOK is not set"); return bad("Sorry, this isn't working right now. Please try again later.", 503); }
  try {
    const r = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ what, items, small, medium, big, kind, email, business, charity, other, held: why.join("; ") }) });
    if (!r.ok) throw new Error(`Airtable hook ${r.status} ${await r.text()}`);
  } catch (e) {
    console.error(e);
    return bad("Sorry, that didn't go through. Please try again in a minute.", 502);
  }
  return ok();
}
