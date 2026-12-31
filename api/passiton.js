// GET /pass-it-on?org=recXXXXXXXXXXXXXX  (vercel.json rewrites it here)
// Sends people to the Pass It On January form, with the charity already filled in when they came from a listing,
// a charity page or a contact link. The form address lives only in api/_campaign.js.
import { CAMPAIGN } from "./_campaign.js";

const BASE_ID = process.env.AIRTABLE_BASE_ID || "appgw8rdpxxxGmWG3";
const ORG_TABLE = "tbl5P54dhVqE7yqZM", ORG_NAME = "fld2jjf0sa3qU5NFc"; // Organizations → Organization Name (the linked-record name the form matches)

export async function GET(req) {
  const org = new URL(req.url).searchParams.get("org") || "";
  let to = CAMPAIGN.form;
  if (/^rec[A-Za-z0-9]{14}$/.test(org) && process.env.AIRTABLE_TOKEN) {
    try {
      const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${ORG_TABLE}/${org}?returnFieldsByFieldId=true`, { headers: { Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}` } });
      const name = r.ok && ((await r.json()).fields || {})[ORG_NAME];
      if (name) to += "?prefill_Charity=" + encodeURIComponent(name);
    } catch (e) { /* the form still works; they pick the charity themselves */ }
  }
  // Each charity's link is cached for an hour, so a busy day doesn't mean one Airtable call per tap.
  return new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
