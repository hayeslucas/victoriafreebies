// POST /api/log?t=search|click|pv  — one function for the site's three logs, to stay under Vercel Hobby's
// 12-function limit. The old addresses still work: vercel.json rewrites /api/search, /api/click and /api/pv here,
// so the pages (and the search check, which blocks /api/search and /api/click) don't change.
// Each log's code is in api/_log-search.js, api/_log-click.js and api/_log-pv.js (files starting with _ aren't functions).
import { POST as search } from "./_log-search.js";
import { POST as click } from "./_log-click.js";
import { POST as pv } from "./_log-pv.js";

const LOGS = { search, click, pv };

export async function POST(request) {
  const log = LOGS[new URL(request.url).searchParams.get("t")];
  if (!log) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return log(request);
}
