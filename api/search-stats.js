// GET /api/search-stats?hours=48   (Authorization: Bearer <STATS_KEY>)
// Read-only list of recent searches from Postgres, combined: each distinct search with how many times it was
// typed, the fewest and most results it got, and when it was last seen. Used by the scheduled search check
// and by chats that tune search (the key is kept in Lucas's private "Search check" scheduled task, not here).
// Also returns clicks per charity for the same window. Nothing about the person is stored, so nothing is returned.
import { db } from "./_db.js";

const json = (o, status = 200) => Response.json(o, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req) {
  if (!process.env.STATS_KEY || req.headers.get("authorization") !== `Bearer ${process.env.STATS_KEY}`) return json({ error: "Not allowed" }, 401);
  const d = db();
  if (!d) return json({ error: "DATABASE_URL is not set" }, 500);
  await d.ready;
  const hours = Math.max(1, Math.min(24 * 3660, parseInt(new URL(req.url).searchParams.get("hours"), 10) || 48));
  const sql = d.sql;
  const [tot] = await sql`SELECT count(*)::int AS total_searches, count(DISTINCT query)::int AS distinct_searches,
      count(*) FILTER (WHERE results = 0)::int AS no_results
    FROM searches WHERE at > now() - make_interval(hours => ${hours})`;
  const searches = await sql`SELECT query, count(*)::int AS times, min(results)::int AS min_results, max(results)::int AS max_results,
      max(at) AS last_seen
    FROM searches WHERE at > now() - make_interval(hours => ${hours})
    GROUP BY query ORDER BY times DESC, query`;
  const clicks = await sql`SELECT org_id, action, count(*)::int AS times
    FROM clicks WHERE at > now() - make_interval(hours => ${hours})
    GROUP BY org_id, action ORDER BY times DESC`;
  return json({ hours, ...tot, searches, clicks });
}
