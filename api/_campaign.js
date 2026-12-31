// Pass It On January: the one place to change the campaign's name, goal, dates and form.
// Everything else (the progress bar, the "I passed it on!" buttons, the redirect to the form, the weekly
// summary) reads it from here. On: false hides the whole campaign from the site.
export const CAMPAIGN = {
  on: true,
  name: "Pass It On January",
  goal: 300, // raise it here when it's reached; the bar and the celebration message follow
  start: "2026-12-31", // donations reported on these dates (Victoria time) count, inclusive. Started a day early (Dec 31) so Lucas could see it working; untick Counted on test rows.
  end: "2027-01-31",
  // After the end date the bar says "Victoria passed on [X] items this January, thank you!" until on is set to false.
  form: "https://airtable.com/appgw8rdpxxxGmWG3/pagIe6WWt7R0TUpwq/form",
};

// Airtable "Campaign Donations" table, read by field ID so renaming a field won't break the site.
const BASE_ID = process.env.AIRTABLE_BASE_ID || "appgw8rdpxxxGmWG3";
const T = { table: "tblBwYSH7X0mFaVIY", items: "fld8ErwS0leJzz56D", kind: "fldYOQwefjvpaITHz", at: "fldhnGXkAWTsaPFoL" };
const TZ = "America/Vancouver";
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date()); // YYYY-MM-DD in Victoria
const dayOf = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));

export function status(c = CAMPAIGN, d = today()) {
  if (!c.on) return "off";
  return d < c.start ? "soon" : d > c.end ? "done" : "live";
}

// Totals of rows with Counted ticked, submitted between start and end (Victoria time).
// Individual rows never leave the server: only the two totals do.
export async function totals(c = CAMPAIGN) {
  let total = 0, used = 0, rows = 0, offset;
  do {
    const p = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100", filterByFormula: "{Counted}" });
    [T.items, T.kind, T.at].forEach((f) => p.append("fields[]", f));
    if (offset) p.set("offset", offset);
    const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${T.table}?${p}`, { headers: { Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}` } });
    if (!r.ok) throw new Error(`Airtable campaign: ${r.status} ${await r.text()}`);
    const body = await r.json();
    for (const rec of body.records) {
      const f = rec.fields || {}, day = dayOf(f[T.at] || rec.createdTime);
      if (day < c.start || day > c.end) continue;
      const n = Math.max(0, Math.min(100, Math.round(Number(f[T.items]) || 0))); // one report counts for at most 100 items, so a typo or prank can't swamp the bar
      total += n; rows++;
      if ((f[T.kind] && (f[T.kind].name || f[T.kind])) === "Used") used += n;
    }
    offset = body.offset;
  } while (offset);
  return { total, used, reports: rows };
}
