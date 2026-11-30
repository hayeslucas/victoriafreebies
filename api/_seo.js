// Shared helpers for the search-engine routes (/org/<charity> pages and /sitemap.xml).
// Charity pages are built in the browser by org.js; these routes add the charity's own title,
// description and a plain list of its needs to the HTML, so Google sees real content for each page.
export const SITE = "https://victoriafreebies.ca";
// Same as slug() in cards.js: keep the two in step or links will break.
export const slug = (name) => String(name || "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// One page per top organization (Cool Aid's sites share the Cool Aid page).
export function topOrgs(data) {
  const { orgs, listings } = data, tops = {};
  for (const l of listings) {
    const o = orgs[l.org];
    if (!o) continue;
    const id = o.parentId && orgs[o.parentId] ? o.parentId : l.org;
    (tops[id] = tops[id] || { id, org: orgs[id], listings: [] }).listings.push(l);
  }
  return Object.values(tops).map((t) => ({ ...t, slug: slug(t.org.name) }));
}
