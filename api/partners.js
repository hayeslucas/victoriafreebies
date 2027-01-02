// GET /api/partners  → { partners: ["Business name", …] }
// Names for the public /partners page: only Reuse Partners with Status = Partner AND "OK to name publicly?" ticked.
// Nothing else about a partner (contacts, codes, reports) ever leaves the server. Cached on Vercel's CDN for 10 minutes.
const BASE_ID = process.env.AIRTABLE_BASE_ID || "appgw8rdpxxxGmWG3";
const P = { table: "tblBPuW5edK3KlPPs", business: "fldfzhNj1vfR9DpH5" };
const CACHE = "public, s-maxage=600, stale-while-revalidate=3600";

export async function GET() {
  try {
    const p = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100", filterByFormula: "AND({Status} = 'Partner', {OK to name publicly?})" });
    p.append("fields[]", P.business);
    const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${P.table}?${p}`, { headers: { Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}` } });
    if (!r.ok) throw new Error(`Airtable partners: ${r.status} ${await r.text()}`);
    const partners = (await r.json()).records.map((rec) => (rec.fields || {})[P.business]).filter(Boolean).sort((a, b) => a.localeCompare(b, "en"));
    return Response.json({ partners }, { headers: { "Cache-Control": CACHE } });
  } catch (e) {
    console.error(e);
    return Response.json({ partners: [], error: "Could not load partners" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
