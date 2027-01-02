// POST /api/pv (rewritten to /api/log?t=pv)  { p: path, r: referring site }  (sent by /pv.js on every page)
// The site's own visit count, kept in Postgres so traffic history outlasts Vercel Analytics' 30 days and its
// monthly event cap. api/weekly-summary.js adds each week's visitors, page views and top referrers to Airtable.
// No cookies and no personal data: the IP address is never stored. To count different visitors per day (as
// Vercel does), the IP, browser and date are mixed with a secret into a short code that changes every day,
// so a visitor can't be followed from one day to the next or traced back to a person.
import { createHash } from "node:crypto";
import { db } from "./_db.js";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|pingdom|monitor|python|curl|wget|httpclient|axios|node-fetch/i;
const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return done();
  let b = null;
  try { b = JSON.parse(await request.text()); } catch (e) { /* ignore */ }
  if (!b) return done();
  const path = String(b.p || "/").split(/[?#]/)[0].slice(0, 200) || "/";
  let ref = String(b.r || "").toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9.-]{1,100}$/.test(ref) || /(^|\.)victoriainkind\.ca$/.test(ref)) ref = "";
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Vancouver" }).format(new Date()); // YYYY-MM-DD
  const ip = (request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "").split(",")[0].trim();
  const salt = process.env.PV_SALT || process.env.CRON_SECRET || "victoriainkind";
  const vid = createHash("sha256").update([salt, day, ip, ua].join("|")).digest("hex").slice(0, 16);
  const d = db();
  if (!d) return done();
  try {
    await d.ready;
    await d.sql`INSERT INTO pageviews (day, path, ref, vid) VALUES (${day}::date, ${path}, ${ref || null}, ${vid})`;
  } catch (e) { console.error(e); /* counting must never break anything */ }
  return done();
}
