// Search and click logs live in Postgres (Neon, connected to this Vercel project), not Airtable,
// so they don't use up Airtable's record limit. Airtable only gets a weekly summary (api/weekly-summary.js).
// DATABASE_URL is added by the Neon integration in Vercel. The tables are created on first use.
import { neon } from "@neondatabase/serverless";

let sql = null, ready = null;

export function db() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  if (!sql) sql = neon(url);
  if (!ready) ready = setup(sql).catch((e) => { ready = null; throw e; });
  return { sql, ready };
}

async function setup(sql) {
  await sql`CREATE TABLE IF NOT EXISTS searches (
    id bigserial PRIMARY KEY,
    at timestamptz NOT NULL DEFAULT now(),
    query text NOT NULL,
    results int NOT NULL DEFAULT 0,
    charities int NOT NULL DEFAULT 0,
    place text NOT NULL DEFAULT 'Search',
    airtable_id text UNIQUE
  )`;
  await sql`CREATE TABLE IF NOT EXISTS clicks (
    id bigserial PRIMARY KEY,
    at timestamptz NOT NULL DEFAULT now(),
    org_id text NOT NULL,
    action text NOT NULL,
    place text NOT NULL DEFAULT 'Search',
    airtable_id text UNIQUE
  )`;
  await sql`CREATE TABLE IF NOT EXISTS pageviews (
    id bigserial PRIMARY KEY,
    at timestamptz NOT NULL DEFAULT now(),
    day date NOT NULL,
    path text NOT NULL,
    ref text,
    vid text NOT NULL
  )`;
  // Kind January: one row per "Count your donation" report, only to spot repeats from one device
  // (vid is the same daily-changing code as pageviews; sig is a hash of what was reported). No report details.
  await sql`CREATE TABLE IF NOT EXISTS gives (
    id bigserial PRIMARY KEY,
    at timestamptz NOT NULL DEFAULT now(),
    day date NOT NULL,
    vid text NOT NULL,
    sig text NOT NULL
  )`;
  await sql`CREATE INDEX IF NOT EXISTS gives_day_vid ON gives (day, vid)`;
  await sql`CREATE INDEX IF NOT EXISTS pageviews_day ON pageviews (day)`;
  await sql`CREATE INDEX IF NOT EXISTS searches_at ON searches (at)`;
  await sql`CREATE INDEX IF NOT EXISTS clicks_at ON clicks (at)`;
}

// Until the database is connected, logs still go to the old Airtable webhook, so nothing is lost.
export async function fallback(hook, row) {
  if (hook) { try { await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row) }); } catch (e) { /* never break the site */ } }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
