// GET /sitemap.xml  (vercel.json rewrites it here): every page search engines should know about,
// including one page per charity. Submit https://victoriainkind.ca/sitemap.xml in Google Search Console.
import { buildData } from "./listings.js";
import { SITE, topOrgs } from "./_seo.js";
import { ITEMS } from "./_items.js";
import { matchItem } from "./itempage.js";

export async function GET() {
  const pages = ["/", "/wish-list", "/org", "/about", "/charities", "/valuable-items", "/post", "/terms", "/privacy"];
  try {
    if (process.env.AIRTABLE_TOKEN) {
      const data = await buildData();
      topOrgs(data).forEach((t) => pages.push("/org/" + t.slug));
      // Item pages ("Where to donate a couch"): only ones with at least one charity asking right now.
      pages.push("/donate");
      ITEMS.forEach((i) => { if (matchItem(i, data).length) pages.push("/donate/" + i.slug); });
    }
  } catch (e) { console.error(e); }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    pages.map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join("\n") + `\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}

// Some checkers send HEAD before GET; answer it the same way (the body is dropped for HEAD).
export const HEAD = GET;
