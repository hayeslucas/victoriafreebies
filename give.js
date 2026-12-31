/* The "Count your donation" page (/i-passed-it-on): fills the charity list from /api/listings (preselecting ?org=rec…), then sends the
   report to /api/give. The campaign name and status come from /api/campaign through pio.js. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var form = $("giveform"), sel = $("g-org"), otherBox = $("g-otherbox"), other = $("g-other"), err = $("g-err"), send = $("g-send");
  var loaded = Date.now(), want = (new URLSearchParams(location.search).get("org") || "");
  if (!/^rec[A-Za-z0-9]{14}$/.test(want)) want = "";

  function opt(v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; return o; }
  function fill(orgs) {
    var list = Object.keys(orgs || {}).map(function (id) { return { id: id, name: orgs[id].name || orgs[id].short || "" }; })
      .filter(function (o) { return o.name; }).sort(function (a, b) { return a.name.localeCompare(b.name, "en"); });
    sel.innerHTML = "";
    sel.appendChild(opt("", "Choose a charity"));
    list.forEach(function (o) { sel.appendChild(opt(o.id, o.name)); });
    sel.appendChild(opt("other", "Another charity (type its name)"));
    if (want && list.some(function (o) { return o.id === want; })) sel.value = want;
    toggle();
  }
  function toggle() { otherBox.hidden = sel.value !== "other"; if (!otherBox.hidden) other.focus(); }
  sel.addEventListener("change", toggle);
  fetch("/api/listings").then(function (r) { return r.json(); }).then(function (d) { fill(d.orgs); })
    .catch(function () { sel.innerHTML = ""; sel.appendChild(opt("other", "Type the charity’s name below")); sel.value = "other"; toggle(); });

  // Hide the form when the campaign isn't running (pio.js adds pio-live to <html> once /api/campaign answers).
  fetch("/api/campaign").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d && d.status !== "live") { form.hidden = true; $("giveoff").hidden = false; }
  }).catch(function () {});

  function fail(msg, field) { err.textContent = msg; err.hidden = false; if (field) field.focus(); }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); err.hidden = true;
    var kind = form.querySelector("input[name=kind]:checked"), size = form.querySelector("input[name=size]:checked"), items = Math.round(Number($("g-items").value));
    var body = {
      org: sel.value !== "other" ? sel.value : "", other: sel.value === "other" ? other.value.trim() : "",
      what: $("g-what").value.trim(), items: items, kind: kind ? kind.value : "", size: size ? size.value : "", email: $("g-email").value.trim(),
      website: $("g-website").value, ms: Date.now() - loaded
    };
    if (!body.org && !body.other) return fail(sel.value === "other" ? "Please type the charity’s name." : "Please choose the charity you gave to.", sel.value === "other" ? other : sel);
    if (!body.what) return fail("Please say what you gave.", $("g-what"));
    if (!(items >= 1 && items <= 100)) return fail("Please enter how many items, from 1 to 100.", $("g-items"));
    if (!body.size) return fail("Please choose what size it was.", form.querySelector("input[name=size]"));
    if (!body.kind) return fail("Please choose new or used.", form.querySelector("input[name=kind]"));
    send.disabled = true; send.textContent = "Sending…";
    fetch("/api/give", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (d) {
        send.disabled = false; send.textContent = "Count it";
        if (!d.ok) return fail(d.error || "Sorry, that didn't go through. Please try again in a minute.");
        $("g-thanks").textContent = "Your " + (items === 1 ? "item is" : items + " items are") + " added to Victoria’s Kind January goal. The bar updates within a few minutes.";
        form.hidden = true; $("givedone").hidden = false; $("givedone").focus();
        window.scrollTo(0, 0);
      })
      .catch(function () { send.disabled = false; send.textContent = "Count it"; fail("Sorry, that didn't go through. Please check your connection and try again."); });
  });
  $("g-again").addEventListener("click", function () {
    form.reset(); if (want) sel.value = want; toggle(); loaded = Date.now();
    $("givedone").hidden = true; form.hidden = false; $("g-what").focus();
  });
})();
