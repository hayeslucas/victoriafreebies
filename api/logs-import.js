// One-time move of the old Searches and Clicks rows from Airtable into Postgres. Remove after the move.
// POST { searches: [{ id, at, query, results, charities, place }], clicks: [{ id, at, org, action, place }] }
// GET returns row counts. Both need "Authorization: Bearer <IMPORT_SECRET>".
// Rows keep their Airtable record ID (airtable_id), so sending the same rows twice adds nothing.
import { db } from "./_db.js";

const json = (o, status = 200) => Response.json(o, { status, headers: { "Cache-Control": "no-store" } });
const ok = (req) => process.env.IMPORT_SECRET && req.headers.get("authorization") === `Bearer ${process.env.IMPORT_SECRET}`;

async function counts(sql) {
  const [s] = await sql`SELECT count(*)::int AS n, count(airtable_id)::int AS imported FROM searches`;
  const [c] = await sql`SELECT count(*)::int AS n, count(airtable_id)::int AS imported FROM clicks`;
  return { searches: s, clicks: c };
}

export async function GET(req) {
  if (!ok(req)) return json({ error: "Not allowed" }, 401);
  const d = db(); if (!d) return json({ error: "DATABASE_URL is not set" }, 500);
  await d.ready;
  return json(await counts(d.sql));
}

export async function POST(req) {
  if (!ok(req)) return json({ error: "Not allowed" }, 401);
  const d = db(); if (!d) return json({ error: "DATABASE_URL is not set" }, 500);
  await d.ready;
  const sql = d.sql, b = await req.json();
  let s = 0, c = 0;
  for (const r of b.searches || []) {
    const rows = await sql`INSERT INTO searches (airtable_id, at, query, results, charities, place)
      VALUES (${r.id}, ${r.at}, ${String(r.query || "").slice(0, 60)}, ${r.results | 0}, ${r.charities | 0}, ${r.place || "Search"})
      ON CONFLICT (airtable_id) DO NOTHING RETURNING id`;
    s += rows.length;
  }
  for (const r of b.clicks || []) {
    if (!/^rec[A-Za-z0-9]{14}$/.test(r.org || "")) continue;
    const rows = await sql`INSERT INTO clicks (airtable_id, at, org_id, action, place)
      VALUES (${r.id}, ${r.at}, ${r.org}, ${r.action}, ${r.place || "Search"})
      ON CONFLICT (airtable_id) DO NOTHING RETURNING id`;
    c += rows.length;
  }
  return json({ added: { searches: s, clicks: c }, ...(await counts(sql)) });
}
