// GET /org/<charity>  (vercel.json rewrites it here)
// Serves org.html with this charity's title, description and a plain list of its needs filled in,
// so search engines and link previews see the real page. org.js then draws the full page as usual.
// If anything goes wrong it serves org.html unchanged, which still works for visitors.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { buildData } from "./listings.js";
import { SITE, esc, slug, topOrgs } from "./_seo.js";

const CACHE = "public, s-maxage=600, stale-while-revalidate=86400";
let shell = null;

export async function GET(req) {
  const url = new URL(req.url);
  const want = (url.searchParams.get("slug") || "").toLowerCase();
  // org.html is bundled with this function (vercel.json "includeFiles"); fetching it over the web is the fallback.
  if (!shell) {
    try { shell = await readFile(join(process.cwd(), "org.html"), "utf8"); }
    catch (e) { const h = await (await fetch(new URL("/org", url.origin))).text(); if (h.includes('id="page"')) shell = h; else return new Response(h, { status: 502 }); }
  }
  let html = shell, status = 200;
  try {
    const tops = process.env.AIRTABLE_TOKEN && want ? topOrgs(await buildData()) : [];
    const t = tops.find((x) => x.slug === want);
    // Short links for posts: /org/<short name> (e.g. /org/vyes, /org/big-brothers-big-sisters) sends people to the
    // full page, so there's still only one address per charity for Google.
    const short = !t && tops.filter((x) => x.org.short && slug(x.org.short) === want);
    if (short && short.length === 1) return new Response(null, { status: 301, headers: { Location: `/org/${short[0].slug}`, "Cache-Control": CACHE } });
    if (t) {
      const name = t.org.short || t.org.name, titles = [...new Set(t.listings.map((l) => l.title))];
      const list = titles.slice(0, 6).join(", ").toLowerCase() + (titles.length > 6 ? " and more" : "");
      const title = `Donate to ${name} in Victoria, BC: what they need · Victoria Freebies`;
      const desc = `${t.org.name} needs ${list}. See exactly what they’re asking for and how to donate in Victoria, BC.`;
      const page = `${SITE}/org/${t.slug}`;
      html = html
        .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title><link rel="canonical" href="${page}"><meta property="og:url" content="${page}">`)
        .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}">`)
        .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(`What ${name} needs right now`)}">`)
        .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}">`)
        .replace(/<h1 id="oname">[^<]*<\/h1>/, `<h1 id="oname">${esc(t.org.name)}</h1>`)
        .replace(/<div class="wrap" id="page" aria-live="polite"><\/div>/,
          `<div class="wrap" id="page" aria-live="polite"><ul class="ssr">` +
          t.listings.map((l) => `<li><b>${esc(l.title)}</b>${l.items ? ": " + esc(l.items) : ""}</li>`).join("") + `</ul></div>`);
    } else if (process.env.AIRTABLE_TOKEN && want) status = 404;
  } catch (e) { console.error(e); }
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": CACHE } });
}

// Some checkers send HEAD before GET; answer it the same way (the body is dropped for HEAD).
export const HEAD = GET;
