/* Shared by the search page and organization pages: the drop-off box, links to organization pages,
   and the Share button. Exposed as window.VF. */
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var APPLE = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  function mapsUrl(a) { return APPLE ? "https://maps.apple.com/?q=" + encodeURIComponent(a) : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(a); }
  function emailLink(e) { return '<a href="mailto:' + esc(e) + '">' + esc(e) + "</a>"; }
  function linkPhones(p) { return esc(p).replace(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g, function (m) { return '<a href="tel:' + m.replace(/[^0-9+]/g, "") + '">' + m + "</a>"; }); }
  /* Addresses with a street number link to maps (Apple Maps on Apple devices, Google Maps elsewhere);
     hovering shows "Open in Maps". Text like "Multiple Locations" stays plain. */
  function addressLink(a) {
    return /\d/.test(a) ? '<a class="maplink" data-tip="Open in Maps ↗" href="' + esc(mapsUrl(a)) + '" target="_blank" rel="noopener">' + esc(a) + '<span class="sr"> (opens in Maps)</span></a>' : esc(a);
  }

  /* The listing's "Drop off?" field in Airtable decides what the box shows:
     "ready" = drop it off at the address and hours; "phone" = call first.
     If the chosen detail is missing, fall back to the other so the donor still has a way to reach them. */
  function howTo(x) {
    var o = x.o, mode = x.dropoff || (o.address ? "ready" : "phone");
    if (mode === "email") return o.email ? "email" : o.phone ? "call" : "none"; // "Email first": never fall back to the address
    if (mode === "ready") return o.address ? "drop" : o.website ? "online" : o.phone ? "arrange" : "none"; // no street address but a website (e.g. a gift tree you shop online): "Give online"
    return o.phone ? "call" : o.address ? "drop" : "none";
  }
  function orgAttr(o) { return o && o.id ? ' data-org="' + esc(o.id) + '"' : ""; }
  function spotBox(x) {
    var o = x.o, h = howTo(x), d = orgAttr(o);
    if (h === "drop") return '<div class="spot"' + d + '><p class="k">Drop it off at</p><p class="big">' + addressLink(o.address) + "</p>" + (o.hours ? '<p class="hrs">' + esc(o.hours) + "</p>" : "") + "</div>";
    if (h === "online") return '<div class="spot"' + d + '><p class="k">Give online</p><p class="big"><a class="givelink" href="' + esc(o.website) + '" target="_blank" rel="noopener">' + esc(String(o.website).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) + "</a></p></div>";
    if (h === "arrange") return '<div class="spot"' + d + '><p class="k">Call to arrange a drop-off</p><p class="big">' + linkPhones(o.phone) + "</p></div>";
    if (h === "call") return '<div class="spot"' + d + '><p class="k">Call first</p><p class="big">' + linkPhones(o.phone) + "</p></div>";
    if (h === "email") return '<div class="spot"' + d + '><p class="k">Email first</p><p class="big">' + emailLink(o.email) + "</p></div>";
    return '<div class="spot none"><p class="k">Contact details coming soon</p></div>';
  }
  /* One listing at several shops (e.g. Beacon's three thrift shops): one card, the first shop shown in full,
     the others in a drop-down. Each shop follows the same rule as a single card (call-first shows no address). */
  function siteLine(x, o) {
    var h = howTo({ dropoff: x.dropoff, o: o }), name = '<b class="sname">' + esc(short(o)) + "</b>";
    if (h === "drop") return '<li' + orgAttr(o) + '>' + name + '<span class="saddr">' + addressLink(o.address) + "</span>" + (o.hours ? '<span class="shrs">' + esc(o.hours) + "</span>" : "") + "</li>";
    if (h === "online") return '<li' + orgAttr(o) + '>' + name + '<span class="sphone"><a class="givelink" href="' + esc(o.website) + '" target="_blank" rel="noopener">Give online</a></span></li>';
    if (h === "call" || h === "arrange") return '<li' + orgAttr(o) + '>' + name + '<span class="sphone">' + linkPhones(o.phone) + "</span></li>";
    if (h === "email") return '<li' + orgAttr(o) + '>' + name + '<span class="sphone">' + emailLink(o.email) + "</span></li>";
    return '<li' + orgAttr(o) + '>' + name + "<span>Contact details coming soon</span></li>";
  }
  function multiSpot(x) {
    var sites = x.sites, h = howTo({ dropoff: x.dropoff, o: sites[0] }), n = sites.length;
    var k = h === "drop" ? "Drop it off at any of " + n + " locations" : h === "email" ? "Email first" : "Call first";
    var notes = sites.every(function (o) { return (o.notes || "") === (sites[0].notes || ""); }) ? sites[0].notes : "";
    return '<div class="spot multi"><p class="k">' + k + '</p><ul class="sites">' + siteLine(x, sites[0]) + "</ul>" +
      '<details class="moresites"><summary>' + (n - 1) + " more location" + (n > 2 ? "s" : "") + '</summary><ul class="sites">' +
      sites.slice(1).map(function (o) { return siteLine(x, o); }).join("") + "</ul></details>" +
      (notes ? '<p class="notes">' + esc(notes) + "</p>" : "") + "</div>";
  }
  /* "Drop-off Instructions" on the organization: standing rules shown under every one of its listings. */
  function spot(x) {
    if (x.sites && x.sites.length > 1) return multiSpot(x); var o = x.o, b = spotBox(x); return o.notes && b.indexOf("spot none") < 0 ? b.replace(/<\/div>$/, '<p class="notes">' + linkText(o.notes) + "</p></div>") : b; }

  /* Organization pages are per parent organization: Swift House, Mount Edwards and the rest share
     one Victoria Cool Aid Society page. A charity with no parent gets its own page. */
  function topId(orgId, orgs) { var o = orgs[orgId] || {}; return o.parentId && orgs[o.parentId] ? o.parentId : orgId; }
  function slug(name) { return String(name || "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function orgUrl(orgId, orgs) { var t = orgs[topId(orgId, orgs)] || {}; return "/org/" + slug(t.name); }

  /* Share: a small menu with Facebook, X, WhatsApp, Email and Copy link, plus the phone's own share sheet
     ("More…", which reaches Instagram, Messages and other apps) where the browser has one. */
  function copy(full, done) {
    function fallback() {
      var t = document.createElement("textarea"); t.value = full; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); done(); } catch (e) { prompt("Copy this link:", full); }
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(done, fallback); else fallback();
  }
  var openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.btn.setAttribute("aria-expanded", "false"); openMenu.el.remove(); openMenu = null; } }
  document.addEventListener("click", function (e) { if (openMenu && !openMenu.el.contains(e.target) && e.target !== openMenu.btn && !openMenu.btn.contains(e.target)) closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openMenu) { var b = openMenu.btn; closeMenu(); b.focus(); } });
  function share(btn, title, text, url) {
    if (openMenu && openMenu.btn === btn) { closeMenu(); return; }
    closeMenu();
    var full = location.origin + url, u = encodeURIComponent(full), t = encodeURIComponent(text);
    var links = [
      ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u],
      ["X (Twitter)", "https://twitter.com/intent/tweet?text=" + t + "&url=" + u],
      ["WhatsApp", "https://wa.me/?text=" + encodeURIComponent(text + " " + full)],
      ["Bluesky", "https://bsky.app/intent/compose?text=" + encodeURIComponent(text + " " + full)],
      ["Email", "mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(text + "\n\n" + full)]
    ];
    var el = document.createElement("div");
    el.className = "sharemenu"; el.setAttribute("role", "menu");
    el.innerHTML = links.map(function (l) { return '<a role="menuitem" href="' + esc(l[1]) + '"' + (l[0] === "Email" ? "" : ' target="_blank" rel="noopener"') + ">" + esc(l[0]) + "</a>"; }).join("") +
      '<button type="button" role="menuitem" data-act="copy">Copy link</button>' +
      (navigator.share ? '<button type="button" role="menuitem" data-act="more">More…</button>' : "");
    el.addEventListener("click", function (e) {
      var a = e.target.closest("[data-act]"); if (!a) { setTimeout(closeMenu, 0); return; }
      if (a.getAttribute("data-act") === "copy") copy(full, function () { a.textContent = "Link copied ✓"; setTimeout(closeMenu, 1200); });
      else { closeMenu(); navigator.share({ title: title, text: text, url: full }).catch(function () {}); }
    });
    btn.insertAdjacentElement("afterend", el);
    btn.setAttribute("aria-expanded", "true");
    openMenu = { btn: btn, el: el };
    var first = el.querySelector("a,button"); if (first) first.focus();
  }
  var SHARE_ICON = '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 13V3M6 7l4-4 4 4M4 11v5h12v-5"/></svg>';

  /* Short everyday name ("Cool Aid") where space is tight; the full name stays on the organization page heading. */
  /* Escaped text with any web address turned into a link, shown short (extremeoutreach.com/...). Used for a listing's
     items and a charity's drop-off instructions, so a charity can point donors to its own instructions page. */
  function linkText(t) {
    return esc(t).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, function (u) {
      var shown = u.replace(/^https?:\/\/(www\.)?/, "").replace(/&amp;/g, "&"), host = shown.split("/")[0];
      return '<a href="' + u + '" target="_blank" rel="noopener">' + esc(host + (shown.length > host.length + 1 ? "/…" : "")) + "</a>";
    });
  }
  function short(o) { return (o && (o.short || o.name)) || ""; }
  /* "Mount Edwards · Cool Aid" for a site, just "Our Place" for a charity on its own. */
  function where(o) { return short(o) + (o && o.parent ? " · " + (o.parentShort || o.parent) : ""); }

  /* Contact clicks: when someone taps Directions (an address), a phone number, an email address or "Give online"
     for a charity, send /api/click the charity and which button. It adds a row to the Clicks table in Airtable,
     a sign a donation is on its way. Once per charity and button per visit, only from the live site.
     Nothing about the person is sent. The charity comes from the nearest data-org (or the org page's
     id="site-<charity>") around the link; links outside a charity's box (footer, share menu) are ignored. */
  var CLICKED = {}, PAGE = /^\/org\b/.test(location.pathname) ? "Charity page" : "Search";
  function clickKind(a) {
    var h = a.getAttribute("href") || "";
    if (/^tel:/i.test(h)) return "Call";
    if (/^mailto:[^?]/i.test(h)) return "Email";
    if (a.classList.contains("maplink") || /maps\.apple\.com|google\.[a-z.]+\/maps/i.test(h)) return "Directions";
    if (a.classList.contains("givelink")) return "Website";
    return "";
  }
  function track(e) {
    var a = e.target.closest && e.target.closest("a[href]"); if (!a || !/(^|\.)victoriainkind\.ca$/.test(location.hostname)) return;
    var kind = clickKind(a), box = kind && a.closest("[data-org],[id^='site-rec']");
    var org = box && (box.getAttribute("data-org") || box.id.replace(/^site-/, ""));
    if (!org || !/^rec[A-Za-z0-9]{14}$/.test(org) || CLICKED[org + kind]) return;
    CLICKED[org + kind] = 1;
    if (window.PIO) window.PIO.prompt(org); // January goal: "Giving this away? Count it toward Victoria's goal"

    var where = a.closest(".mp") ? "Map" : PAGE;
    var body = JSON.stringify({ org: org, action: kind, where: where });
    try { if (!(navigator.sendBeacon && navigator.sendBeacon("/api/click", new Blob([body], { type: "application/json" })))) fetch("/api/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true }); } catch (err) { /* never break the link */ }
  }
  document.addEventListener("click", track, true);
  document.addEventListener("auxclick", track, true); // middle-click "open in new tab"

  window.VF = { linkText: linkText, short: short, where: where, emailLink: emailLink, esc: esc, mapsUrl: mapsUrl, linkPhones: linkPhones, addressLink: addressLink, howTo: howTo, spot: spot, topId: topId, slug: slug, orgUrl: orgUrl, share: share, SHARE_ICON: SHARE_ICON };
})();
