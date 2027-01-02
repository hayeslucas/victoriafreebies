// GET /api/weekly-summary  (Vercel cron, Mondays; see vercel.json)
// Sums up last week's searches and clicks from Postgres and sends one row to Airtable's Weekly Summary
// table through the "Log weekly summary" automation's webhook (AIRTABLE_SUMMARY_HOOK):
// top searches, every search of the week (allSearches), searches that found nothing, clicks per charity, and
// visitors, page views and top referrers from the site's own visit count (api/_log-pv.js).
// Vercel's cron sends "Authorization: Bearer <CRON_SECRET>". To redo a week by hand:
//   curl -H "Authorization: Bearer $CRON_SECRET" "https://victoriainkind.ca/api/weekly-summary?week=2026-11-30"
// (week = the Monday it starts, Victoria time; add &dry=1 to see the summary without sending it).
import { db } from "./_db.js";
import { buildData } from "./listings.js";
import { CAMPAIGN, totals } from "./_campaign.js";

const TZ = "America/Vancouver";
const json = (o, status = 200) => Response.json(o, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req) {
  const url = new URL(req.url);
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return json({ error: "Not allowed" }, 401);
  const d = db();
  if (!d) return json({ error: "DATABASE_URL is not set" }, 500);
  await d.ready;
  const sql = d.sql;
  const want = url.searchParams.get("week");
  // The Monday that starts the week, in Victoria time: the given one, or last week's.
  const [{ start }] = /^\d{4}-\d{2}-\d{2}$/.test(want || "")
    ? await sql`SELECT to_char(${want}::date, 'YYYY-MM-DD') AS start`
    : await sql`SELECT to_char(date_trunc('week', now() AT TIME ZONE ${TZ}) - interval '7 days', 'YYYY-MM-DD') AS start`;

  const [tot] = await sql`SELECT count(*)::int AS n, count(*) FILTER (WHERE results = 0)::int AS none
    FROM searches WHERE (at AT TIME ZONE ${TZ}) >= ${start}::date AND (at AT TIME ZONE ${TZ}) < ${start}::date + 7`;
  const top = await sql`SELECT query, count(*)::int AS n FROM searches
    WHERE (at AT TIME ZONE ${TZ}) >= ${start}::date AND (at AT TIME ZONE ${TZ}) < ${start}::date + 7
    GROUP BY query ORDER BY n DESC, query LIMIT 25`;
  // Every search of the week with its count: a second, permanent copy of what people looked for, kept in Airtable.
  const all = await sql`SELECT query, count(*)::int AS n, max(results)::int AS found FROM searches
    WHERE (at AT TIME ZONE ${TZ}) >= ${start}::date AND (at AT TIME ZONE ${TZ}) < ${start}::date + 7
    GROUP BY query ORDER BY n DESC, query`;
  // Searches that found nothing; skip 1-2 letter fragments typed on the way to a word.
  const none = await sql`SELECT query, count(*)::int AS n FROM searches
    WHERE results = 0 AND length(query) > 2
      AND (at AT TIME ZONE ${TZ}) >= ${start}::date AND (at AT TIME ZONE ${TZ}) < ${start}::date + 7
    GROUP BY query ORDER BY n DESC, query LIMIT 40`;
  const clicks = await sql`SELECT org_id, count(*)::int AS n,
      count(*) FILTER (WHERE action = 'Directions')::int AS directions, count(*) FILTER (WHERE action = 'Call')::int AS calls,
      count(*) FILTER (WHERE action = 'Email')::int AS emails, count(*) FILTER (WHERE action = 'Website')::int AS websites
    FROM clicks WHERE (at AT TIME ZONE ${TZ}) >= ${start}::date AND (at AT TIME ZONE ${TZ}) < ${start}::date + 7
    GROUP BY org_id ORDER BY n DESC`;

  // Visitors are counted the way Vercel counts them: different visitors each day, added up over the week.
  const [pv] = await sql`SELECT count(*)::int AS views, count(DISTINCT (day, vid))::int AS visitors
    FROM pageviews WHERE day >= ${start}::date AND day < ${start}::date + 7`;
  const refs = await sql`SELECT coalesce(ref, '') AS ref, count(DISTINCT (day, vid))::int AS n
    FROM pageviews WHERE day >= ${start}::date AND day < ${start}::date + 7
    GROUP BY 1 ORDER BY n DESC, ref LIMIT 10`;
  const k = (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "K" : String(n));

  // January goal (api/_campaign.js): the running total so far, for weeks that overlap the campaign.
  let campaign = null;
  const [{ last }] = await sql`SELECT to_char(${start}::date + 6, 'YYYY-MM-DD') AS last`;
  if (CAMPAIGN.on && start <= CAMPAIGN.end && last >= CAMPAIGN.start) {
    try { campaign = await totals(); } catch (e) { console.error(e); }
  }

  let orgs = {};
  try { orgs = (await buildData()).orgs || {}; } catch (e) { /* names are a nicety; IDs still link the charity */ }
  const name = (id) => (orgs[id] && (orgs[id].short || orgs[id].name)) || id;
  const parts = (c) => [["directions", c.directions], ["call", c.calls], ["email", c.emails], ["website", c.websites]].filter((p) => p[1]).map((p) => `${p[1]} ${p[0]}`).join(", ");
  const summary = {
    week: start,
    searches: tot.n,
    noResults: tot.none,
    clicks: clicks.reduce((s, c) => s + c.n, 0),
    topSearches: top.map((r) => `${r.query} (${r.n})`).join("\n"),
    allSearches: all.map((r) => `${r.query} (${r.n}${r.found ? "" : ", no results"})`).join("\n").slice(0, 95000),
    noResultSearches: none.map((r) => `${r.query} (${r.n})`).join("\n"),
    clicksByCharity: clicks.map((c) => `${name(c.org_id)}: ${c.n} (${parts(c)})`).join("\n"),
    charityIds: clicks.map((c) => c.org_id).join(","),
    visitors: pv.visitors,
    pageviews: pv.views,
    topReferrers: refs.map((r) => `${r.ref || "Direct"} ${k(r.n)}`).join("\n"),
    ...(campaign ? { campaignItems: campaign.total, campaignUsed: campaign.used, campaignLbs: campaign.lbs, campaignHeld: campaign.held } : {}),
  };
  if (url.searchParams.get("dry")) return json(summary);
  const hook = process.env.AIRTABLE_SUMMARY_HOOK;
  if (!hook) return json({ error: "AIRTABLE_SUMMARY_HOOK is not set", summary }, 500);
  const r = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(summary) });
  return json({ sent: r.ok, summary });
}
