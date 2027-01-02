// January goal: the one place to change the campaign's name, tagline, goal and dates.
// Everything else (the progress bar, the "Count it" buttons and page, the weekly summary) reads it from here.
// On: false hides the whole campaign from the site.
export const CAMPAIGN = {
  on: true,
  name: "Victoria’s January goal", // shown as the bar's label (in capitals)
  tagline: "Give it to someone who needs it.",
  goal: 300, // raise it here when it's reached; the bar and the celebration message follow
  start: "2026-12-31", // donations reported on these dates (Victoria time) count, inclusive. Started a day early (Dec 31) so Lucas could see it working; untick Counted on test rows.
  end: "2027-01-31",
  // After the end date the bar says "Victoria gave [X] items this January, thank you!" until on is set to false.
  // Reports that look unusual arrive in Airtable with Counted unticked and "Held because" filled in, for Lucas to check.
  hold: { items: 50, big: 3, perDay: 5 }, // more than 50 items in all, more than 3 big things, or past 5 reports a day from one device
};
// People count Small, Medium and Big things with + and − buttons. Airtable adds them up (formula field Items) and
// estimates pounds (formula field Estimated lbs: 1, 15 and 100 lb each); edit those formulas to change the weights.

// Airtable "Campaign Donations" table, read by field ID so renaming a field won't break the site.
const BASE_ID = process.env.AIRTABLE_BASE_ID || "appgw8rdpxxxGmWG3";
const T = { table: "tblBwYSH7X0mFaVIY", items: "fld7E2nFh78bgMnuJ", kind: "fldYOQwefjvpaITHz", at: "fldhnGXkAWTsaPFoL", lbs: "flddmWjFCqI4M1TRz", counted: "fldBneWFPYLulUMcb", held: "fldf9zBU7nkvc105q", verification: "fldDjVFBusUhyBmhe", given: "fldNzj0sG40rxID6k" };
// The table is shared with Reuse Partner reports. A row is on the bar when Counted is ticked, its Verification isn't
// "Needs proof" or "Private record", and it was given in the campaign window: Date given if filled in (rows added later
// for earlier donations), otherwise Submitted at. Airtable's "On the January bar" column shows the same rule; keep its
// dates in step with start/end above.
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
    [T.items, T.kind, T.at, T.lbs, T.counted, T.held, T.verification, T.given].forEach((f) => p.append("fields[]", f));
    if (offset) p.set("offset", offset);
    const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${T.table}?${p}`, { headers: { Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}` } });
    if (!r.ok) throw new Error(`Airtable campaign: ${r.status} ${await r.text()}`);
    const body = await r.json();
    for (const rec of body.records) {
      const f = rec.fields || {}, day = /^\d{4}-\d{2}-\d{2}$/.test(f[T.given] || "") ? f[T.given] : dayOf(f[T.at] || rec.createdTime);
      if (day < c.start || day > c.end) continue;
      const v = f[T.verification] && (f[T.verification].name || f[T.verification]);
      if (v === "Needs proof" || v === "Private record") continue; // Reuse Partner reports count only once verified (api/report.js)
      if (!f[T.counted]) { held++; continue; } // held and not approved yet: not on the bar
      const n = Math.max(0, Math.min(600, Math.round(Number(f[T.items]) || 0))); // one report counts for at most 600 items (anything over 50 is held for a look first)
      total += n; rows++;
      lbs += Math.max(0, Math.min(30000, Math.round(Number(f[T.lbs]) || n)));
      if ((f[T.kind] && (f[T.kind].name || f[T.kind])) === "Used") used += n;
    }
    offset = body.offset;
  } while (offset);
  return { total, used, lbs, held, reports: rows };
}
