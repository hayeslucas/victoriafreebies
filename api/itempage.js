// GET /donate/<item> and /donate  (vercel.json rewrites them here)
// "Where to donate a couch in Victoria, BC": one page per common item, built from the live listings,
// so people searching Google for that item find the charities that want it. Not linked from the
// site's menus; listed in /sitemap.xml. Items and the words they match are in _items.js.
import { buildData } from "./listings.js";
import { SITE, esc, slug } from "./_seo.js";
import { ITEMS } from "./_items.js";

const CACHE = "public, s-maxage=600, stale-while-revalidate=86400";
const TOP = "<div class=\"topbar\" id=\"topbar\"><nav class=\"wrap\" aria-label=\"Main\"><a class=\"logo\" href=\"/\"><svg class=\"logo-mark\" viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"28\" height=\"28\" rx=\"9\"/><path d=\"M16 24s-7.5-4.6-7.5-9.6A4.1 4.1 0 0 1 16 12a4.1 4.1 0 0 1 7.5 2.4C23.5 19.4 16 24 16 24z\"/></svg><span>Victoria In Kind</span></a><div class=\"navlinks\"><span class=\"navpill\" aria-hidden=\"true\"></span><a href=\"/\"><svg class=\"ico\" viewBox=\"0 0 20 20\" aria-hidden=\"true\"><circle cx=\"8.5\" cy=\"8.5\" r=\"5.5\"/><path d=\"m13 13 4.5 4.5\"/></svg>Search</a><a href=\"/wish-list\">Wish List<span class=\"new\" aria-label=\"new\">NEW</span></a><a href=\"/org\"><span class=\"full\">All Charities</span><span class=\"short\">Charities</span></a><a href=\"/about\">About</a></div></nav></div>";
const FOOT = "<footer><div class=\"wrap\">Victoria In Kind is a community project. Spot something out of date? Email <a href=\"mailto:hello@victoriainkind.ca\">hello@victoriainkind.ca</a>. \u00b7 <a href=\"/charities\">For charities</a> \u00b7 <a href=\"/about\">About</a> \u00b7 <a href=\"/terms\">Terms</a> \u00b7 <a href=\"/privacy\">Privacy</a></div></footer>";
const ICONS = "<link rel=\"icon\" href=\"/icons/favicon.svg\" type=\"image/svg+xml\"><link rel=\"icon\" href=\"/icons/favicon-32.png\" sizes=\"32x32\" type=\"image/png\"><link rel=\"apple-touch-icon\" href=\"/icons/apple-touch-icon.png\"><link rel=\"manifest\" href=\"/site.webmanifest\"><meta name=\"theme-color\" content=\"#0b5d57\">\n<meta property=\"og:image\" content=\"https://victoriainkind.ca/icons/og.png\"><meta property=\"og:image:width\" content=\"1200\"><meta property=\"og:image:height\" content=\"630\"><meta property=\"og:image:alt\" content=\"Victoria In Kind: Have something to donate? Find out exactly who needs it.\"><meta name=\"twitter:card\" content=\"summary_large_image\">";

// A sentence that starts with "No" or "Not" ("No pillows.") is what a charity does NOT take.
const sentences = (s) => String(s || "").split(/(?<=[.;])\s+/);
const wanted = (s) => sentences(s).filter((p) => !/^(no|not)\b/i.test(p)).join(" ");
const unwanted = (s) => sentences(s).filter((p) => /^(no|not)\b/i.test(p)).join(" ");
const PET = /\b(pets?|dogs?|cats?|kittens?|puppies|animals?|wildlife|kibble)\b/i;

// Listings for one item, best first: the title names it, then the details or Search words do,
// then catch-all listings ("Clothing" at a thrift store). Drop-off-ready listings first within each.
export function matchItem(item, data) {
  const { orgs, listings } = data, groups = new Map();
  for (const l of listings) {
    const o = orgs[l.org] || {};
    const clean = (s) => (item.not ? String(s || "").replace(new RegExp(item.not.source, "gi"), " ") : String(s || ""));
    const title = clean(l.title), body = clean(wanted(l.items) + " " + l.kw);
    if (item.match.test(clean(unwanted(l.items) + " " + unwanted(o.notes)))) continue; // "No mattresses."
    const isPet = l.category === "Pet Supplies" || PET.test(l.title);
    if (!item.pet && isPet) continue;
    let rank = item.match.test(title) ? 3 : item.match.test(body) ? 2 : item.broad && item.broad.test(l.title) ? 1 : 0;
    if (!rank) continue;
    const key = String(l.id).split("-")[0], g = groups.get(key);
    if (g) { g.sites.push(l); continue; }
    groups.set(key, { l, rank, sites: [l] });
  }
  return [...groups.values()].sort((a, b) => b.rank - a.rank || (b.l.dropoff === "ready") - (a.l.dropoff === "ready") || a.l.title.localeCompare(b.l.title));
}

function topOf(orgId, orgs) { const o = orgs[orgId] || {}; return o.parentId && orgs[o.parentId] ? o.parentId : orgId; }
function how(l, o) {
  if (l.dropoff === "phone" && o.phone) return `<b>Call first:</b> ${esc(o.phone)}`;
  if (l.dropoff === "email" && o.email) return `<b>Email first:</b> ${esc(o.email)}`;
  if (o.address) return `<b>Drop off:</b> ${esc(o.address)}${o.hours ? " · " + esc(o.hours) : ""}`;
  if (o.website) return `<b>Give online:</b> <a href="${esc(o.website)}" rel="noopener">${esc(o.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>`;
  return o.phone ? `<b>Call:</b> ${esc(o.phone)}` : "";
}
function card(g, orgs) {
  const l = g.l, top = orgs[topOf(l.org, orgs)] || {}, url = "/org/" + slug(top.name);
  const where = g.sites.length > 1 ? `${esc(top.short || top.name)} · ${g.sites.length} locations` : esc((orgs[l.org] || {}).short && orgs[l.org].parent ? `${orgs[l.org].short} · ${orgs[l.org].parentShort}` : (orgs[l.org] || top).short || top.name);
  const hows = g.sites.length > 1 ? g.sites.map((s) => `<li>${esc((orgs[s.org] || {}).short || "")}: ${how(s, orgs[s.org] || {})}</li>`).join("") : `<li>${how(l, orgs[l.org] || {})}</li>`;
  return `<article class="res"><p class="org"><a href="${url}">${where}</a></p><h3 class="want">${esc(l.title)}</h3>` +
    (l.items && l.items.toLowerCase() !== l.title.toLowerCase() ? `<p class="items">${esc(l.items)}</p>` : "") +
    (l.case ? `<p class="why">♥ ${esc(l.case)}</p>` : "") +
    `<ul class="itemhow">${hows}</ul><p class="cardfoot"><a class="also" href="${url}">More about ${esc(top.short || top.name)} <span aria-hidden="true">→</span></a><a class="piobtn" href="/i-passed-it-on${/^rec[A-Za-z0-9]{14}$/.test(l.org || "") ? "?org=" + l.org : ""}">Gave here? Count it <span aria-hidden="true">→</span></a></p></article>`;
}
function page({ title, desc, canonical, h1, sub, body, noindex }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canonical}">${noindex ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:site_name" content="Victoria In Kind"><meta property="og:type" content="website"><meta property="og:title" content="${esc(h1)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canonical}">
${ICONS}
<link rel="stylesheet" href="/styles.css">
<style>.itemhow{list-style:none;padding:0;margin:0 0 4px;font:17px/1.45 system-ui,sans-serif}.itemhow li{margin:2px 0}.itemlinks{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none;font:16px system-ui,sans-serif}.itemlinks a{display:inline-block;padding:6px 12px;border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none}.itemlinks a:hover{border-color:var(--brand);color:var(--brand)}</style>
<script defer src="/_vercel/insights/script.js"></script><script defer src="/pv.js"></script><script defer src="/pio.js"></script>
</head><body>
${TOP}
<header><div class="wrap"><div class="hero">
<h1>${esc(h1)}</h1>
<p class="sub">${sub}</p>
</div></div></header>
<main><div class="wrap">
${body}
</div></main>
${FOOT}
<script src="/nav.js" defer></script>
</body></html>`;
}

export async function GET(req) {
  const url = new URL(req.url), want = (url.searchParams.get("item") || "").toLowerCase();
  const item = ITEMS.find((i) => i.slug === want);
  if (want && !item) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  let data;
  try { data = await buildData(); } catch (e) { console.error(e); return new Response("Could not load listings", { status: 502 }); }
  const others = (except) => `<h2>Other things you can donate in Victoria</h2><ul class="itemlinks">` +
    ITEMS.filter((i) => i !== except).map((i) => `<li><a href="/donate/${i.slug}">${esc(i.short.charAt(0).toUpperCase() + i.short.slice(1))}</a></li>`).join("") + `</ul>`;
  let html;
  if (!item) {
    html = page({
      title: "Where to donate in Victoria, BC · Victoria In Kind",
      desc: "Find which Victoria, BC charities need the things you want to give away: furniture, clothing, towels, books, toys and more.",
      canonical: `${SITE}/donate`, h1: "Where to donate in Victoria, BC",
      sub: `Pick an item to see which local charities are asking for it right now. Or <a href="/">search for anything</a>.`,
      body: others(null),
    });
  } else {
    const groups = matchItem(item, data), n = groups.length;
    const names = [...new Set(groups.map((g) => { const t = data.orgs[topOf(g.l.org, data.orgs)] || {}; return t.short || t.name; }))];
    const cap = item.name.charAt(0).toUpperCase() + item.name.slice(1);
    html = page({
      title: `Where to donate ${item.name} in Victoria, BC · Victoria In Kind`,
      desc: n ? `${names.length} Victoria charit${names.length === 1 ? "y is" : "ies are"} asking for ${item.short} right now, including ${names.slice(0, 3).join(", ")}. See what they need and how to drop it off.` : `See which Victoria, BC charities need ${item.short}, and how to donate.`,
      canonical: `${SITE}/donate/${item.slug}`, h1: `Where to donate ${item.name} in Victoria, BC`,
      sub: n ? `${names.length} local charit${names.length === 1 ? "y is" : "ies are"} asking for ${esc(item.short)} right now. Updated as charities change what they need.` : `No charity is asking for ${esc(item.short)} right now. Check back soon, or <a href="/">search for something else</a>.`,
      body: (n ? groups.map((g) => card(g, data.orgs)).join("") + `<p class="cta"><a class="bigbtn" href="/?q=${encodeURIComponent(item.q)}">See the map and all results <span aria-hidden="true">→</span></a></p>` : "") + others(item),
      noindex: !n,
    });
  }
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": CACHE } });
}
export const HEAD = GET;
