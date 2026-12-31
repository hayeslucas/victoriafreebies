// Kind January: the one place to change the campaign's name, tagline, goal and dates.
// Everything else (the progress bar, the "Count it" buttons and page, the weekly summary) reads it from here.
// On: false hides the whole campaign from the site.
export const CAMPAIGN = {
  on: true,
  name: "Kind January",
  tagline: "Give it to someone who needs it.",
  goal: 300, // raise it here when it's reached; the bar and the celebration message follow
  start: "2026-12-31", // donations reported on these dates (Victoria time) count, inclusive. Started a day early (Dec 31) so Lucas could see it working; untick Counted on test rows.
  end: "2027-01-31",
  // After the end date the bar says "Victoria gave [X] items this Kind January, thank you!" until on is set to false.
  // Reports that look unusual arrive in Airtable with Counted unticked and "Held because" filled in, for Lucas to check.
  hold: { items: 25, big: 3, perDay: 5 }, // more than 25 items, more than 3 big furniture items, or past 5 reports a day from one device
};

// The "What size was it?" choices on the Count your donation page. Must match the Size choices in Airtable;
// the estimated pounds per item for each are in the Airtable formula field "Estimated lbs".
export const SIZES = ["Small things", "A bag or box", "Small furniture or appliance", "Big furniture"];

// Airtable "Campaign Donations" table, read by field ID so renaming a field won't break the site.
const BASE_ID = process.env.AIRTABLE_BASE_ID || "appgw8rdpxxxGmWG3";
const T = { table: "tblBwYSH7X0mFaVIY", items: "fld8ErwS0leJzz56D", kind: "fldYOQwefjvpaITHz", at: "fldhnGXkAWTsaPFoL", lbs: "flddmWjFCqI4M1TRz", counted: "fldBneWFPYLulUMcb", held: "fldf9zBU7nkvc105q" };
const TZ = "America/Vancouver";
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date()); // YYYY-MM-DD in Victoria
const dayOf = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));

export function status(c = CAMPAIGN, d = today()) {
  if (!c.on) return "off";
  return d < c.start ? "soon" : d > c.end ? "done" : "live";
}

// Totals of rows with Counted ticked, submitted between start and end (Victoria time), plus how many held
// reports are still waiting for a look. Individual rows never leave the server: only the totals do.
export async function totals(c = CAMPAIGN) {
  let total = 0, used = 0, lbs = 0, held = 0, rows = 0, offset;
  do {
    const p = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100", filterByFormula: "OR({Counted}, {Held because} != '')" });
    [T.items, T.kind, T.at, T.lbs, T.counted, T.held].forEach((f) => p.append("fields[]", f));
    if (offset) p.set("offset", offset);
    const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${T.table}?${p}`, { headers: { Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}` } });
    if (!r.ok) throw new Error(`Airtable campaign: ${r.status} ${await r.text()}`);
    const body = await r.json();
    for (const rec of body.records) {
      const f = rec.fields || {}, day = dayOf(f[T.at] || rec.createdTime);
      if (day < c.start || day > c.end) continue;
      if (!f[T.counted]) { held++; continue; } // held and not approved yet: not on the bar
      const n = Math.max(0, Math.min(100, Math.round(Number(f[T.items]) || 0))); // one report counts for at most 100 items, so a typo or prank can't swamp the bar
      total += n; rows++;
      lbs += Math.max(0, Math.min(10000, Math.round(Number(f[T.lbs]) || n)));
      if ((f[T.kind] && (f[T.kind].name || f[T.kind])) === "Used") used += n;
    }
    offset = body.offset;
  } while (offset);
  return { total, used, lbs, held, reports: rows };
}
