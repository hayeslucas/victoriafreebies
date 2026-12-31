// GET /api/campaign  → { name, tagline, goal, start, end, status, total, used, lbs }
// The progress bar reads this. Cached on Vercel's CDN for 3 minutes, so Airtable is called at most about once
// every few minutes however many people view the site; a busy weekend costs nothing extra.
import { CAMPAIGN, status, totals } from "./_campaign.js";

const CACHE = "public, s-maxage=180, stale-while-revalidate=600";

export async function GET() {
  const s = status();
  const out = { name: CAMPAIGN.name, tagline: CAMPAIGN.tagline, goal: CAMPAIGN.goal, start: CAMPAIGN.start, end: CAMPAIGN.end, status: s, total: 0, used: 0, lbs: 0 };
  if (s === "off" || s === "soon") return Response.json(out, { headers: { "Cache-Control": CACHE } });
  try {
    const t = await totals();
    return Response.json({ ...out, total: t.total, used: t.used, lbs: t.lbs }, { headers: { "Cache-Control": CACHE } });
  } catch (e) {
    console.error(e);
    return Response.json({ ...out, error: "Could not load totals" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
