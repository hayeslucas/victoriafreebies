/* The Reuse Partner report page (/report/<code>): checks the code with /api/report, fills the charity list from
   /api/listings, then sends the report to /api/report. After sending, the partner is asked to email a photo. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var form = $("giveform"), sel = $("g-org"), otherBox = $("g-otherbox"), other = $("g-other"), err = $("g-err"), send = $("g-send");
  var code = (location.pathname.split("/report/")[1] || "").replace(/\/.*$/, "").toLowerCase(), business = "", loaded = Date.now();

  function today() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function resetDate() { $("g-date").value = today(); $("g-date").max = today(); }

  function showBad(msg) { if (msg) $("r-badmsg").textContent = msg; $("r-bad").hidden = false; form.hidden = true; }
  fetch("/api/report?code=" + encodeURIComponent(code)).then(function (r) { return r.json(); }).then(function (d) {
    if (!d.ok) return showBad(d.error);
    business = d.business || "";
    $("r-sub").textContent = "Reporting for " + business + ". Tell us what was given to a Victoria charity. Takes a minute.";
    $("r-mail").href = "mailto:info@victoriainkind.ca?subject=" + encodeURIComponent("Photo: " + business + " donation");
    form.hidden = false; resetDate();
  }).catch(function () { showBad("Sorry, this isn’t working right now. Please try again later."); });

  function opt(v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; return o; }
  function fill(orgs) {
    var list = Object.keys(orgs || {}).map(function (id) { return { id: id, name: orgs[id].name || orgs[id].short || "" }; })
      .filter(function (o) { return o.name; }).sort(function (a, b) { return a.name.localeCompare(b.name, "en"); });
    sel.innerHTML = "";
    sel.appendChild(opt("", "Choose a charity"));
    list.forEach(function (o) { sel.appendChild(opt(o.id, o.name)); });
    sel.appendChild(opt("other", "Another charity (type its name)"));
    toggle();
  }
  function toggle() { otherBox.hidden = sel.value !== "other"; if (!otherBox.hidden) other.focus(); }
  sel.addEventListener("change", toggle);
  fetch("/api/listings").then(function (r) { return r.json(); }).then(function (d) { fill(d.orgs); })
    .catch(function () { sel.innerHTML = ""; sel.appendChild(opt("other", "Type the charity’s name below")); sel.value = "other"; toggle(); });

  var KEYS = ["small", "medium", "big"];
  function num(k) { var v = Math.round(Number($("g-" + k).value)); return v > 0 ? Math.min(v, 500) : 0; }
  function counts() { var c = {}; KEYS.forEach(function (k) { c[k] = num(k); }); c.total = c.small + c.medium + c.big; return c; }
  function showTotal() { var t = counts().total; $("g-total").textContent = t + (t === 1 ? " item" : " items"); }
  form.addEventListener("input", function () { err.hidden = true; });
  form.addEventListener("click", function (e) {
    var b = e.target.closest(".gpm"); if (!b) return;
    err.hidden = true;
    var k = b.getAttribute("data-step"); $("g-" + k).value = Math.max(0, Math.min(500, num(k) + Number(b.getAttribute("data-d")))); showTotal();
  });
  KEYS.forEach(function (k) { $("g-" + k).max = 500; $("g-" + k).addEventListener("input", showTotal); });

  function fail(msg, field) { err.textContent = msg; err.hidden = false; if (field) field.focus(); }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); err.hidden = true;
    var kind = form.querySelector("input[name=kind]:checked"), c = counts();
    var body = {
      code: code, org: sel.value !== "other" ? sel.value : "", other: sel.value === "other" ? other.value.trim() : "",
      what: $("g-what").value.trim(), small: c.small, medium: c.medium, big: c.big, kind: kind ? kind.value : "",
      date: $("g-date").value, by: $("g-by").value.trim(), confirm: $("g-confirm").checked,
      website: $("g-website").value, ms: Date.now() - loaded
    };
    if (!body.org && !body.other) return fail(sel.value === "other" ? "Please type the charity’s name." : "Please choose the charity.", sel.value === "other" ? other : sel);
    if (!body.what) return fail("Please say what was given.", $("g-what"));
    if (c.total < 1) return fail("Please tap + to count what was given.", form.querySelector(".gpm[data-d='1']"));
    if (!body.kind) return fail("Please choose new or used.", form.querySelector("input[name=kind]"));
    if (!body.date) return fail("Please add the date it was given.", $("g-date"));
    if (!body.by) return fail("Please add your name.", $("g-by"));
    if (!body.confirm) return fail("Please tick the box to confirm the items reached the charity.", $("g-confirm"));
    send.disabled = true; send.textContent = "Sending…";
    fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (d) {
        send.disabled = false; send.textContent = "Send report";
        if (!d.ok) return fail(d.error || "Sorry, that didn't go through. Please try again in a minute.");
        form.hidden = true; $("givedone").hidden = false; $("givedone").focus();
        window.scrollTo(0, 0);
      })
      .catch(function () { send.disabled = false; send.textContent = "Send report"; fail("Sorry, that didn't go through. Please check your connection and try again."); });
  });
  $("g-again").addEventListener("click", function () {
    var by = $("g-by").value;
    form.reset(); toggle(); showTotal(); resetDate(); $("g-by").value = by; loaded = Date.now();
    $("givedone").hidden = true; form.hidden = false; $("g-what").focus();
  });
})();
