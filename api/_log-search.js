// POST /api/search (rewritten to /api/log?t=search)  { search, results, charities, where }
// Saves what donors search for to the searches table in Postgres (api/_db.js). Nothing about the person
// is saved: no IP address, no browser details, only the words typed and how many results they got.
import { db, fallback } from "./_db.js";

const WHERE = ["Search", "Wish List", "Map"];
const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  let b = null;
  try { b = JSON.parse(await request.text()); } catch (e) { /* ignore */ }
  const search = String((b && b.search) || "").toLowerCase().replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
  const num = (v) => Math.max(0, Math.min(999, parseInt(v, 10) || 0));
  const d = db();
  if (search.length < 2) return done();
  const row = { search, results: num(b.results), charities: num(b.charities), where: WHERE.indexOf(b.where) > -1 ? b.where : "Search" };
  if (!d) return fallback(process.env.AIRTABLE_SEARCH_HOOK, row);
  try {
    await d.ready;
    await d.sql`INSERT INTO searches (query, results, charities, place)
      VALUES (${row.search}, ${row.results}, ${row.charities}, ${row.where})`;
  } catch (e) { console.error(e); /* logging must never break anything */ }
  return done();
}
