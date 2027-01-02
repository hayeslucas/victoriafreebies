// POST /api/click (rewritten to /api/log?t=click)  { org, action, where }
// Counts taps on a charity's contact details (Directions, Call, Email, Website): a sign someone is on their way
// to donate. Saves a row to the clicks table in Postgres (api/_db.js). Nothing about the person is saved:
// only which charity (its Airtable record ID) and which button.
import { db, fallback } from "./_db.js";

const ACTIONS = ["Directions", "Call", "Email", "Website"];
const WHERE = ["Search", "Charity page", "Map"];
const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  let b = null;
  try { b = JSON.parse(await request.text()); } catch (e) { /* ignore */ }
  const org = String((b && b.org) || "");
  const d = db();
  if (!/^rec[A-Za-z0-9]{14}$/.test(org) || ACTIONS.indexOf(b.action) < 0) return done();
  const row = { org, action: b.action, where: WHERE.indexOf(b.where) > -1 ? b.where : "Search" };
  if (!d) return fallback(process.env.AIRTABLE_CLICK_HOOK, row);
  try {
    await d.ready;
    await d.sql`INSERT INTO clicks (org_id, action, place)
      VALUES (${row.org}, ${row.action}, ${row.where})`;
  } catch (e) { console.error(e); /* logging must never break anything */ }
  return done();
}
