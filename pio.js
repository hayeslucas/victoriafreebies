/* Pass It On January: the progress bar (#pio on the home page), the "I passed it on!" buttons (.piobtn) and the
   gentle prompt after someone taps a charity's Directions, Call, Email or Website link.
   Name, goal and dates come from /api/campaign (set in api/_campaign.js), a total cached for a few minutes. */
(function () {
  "use strict";
  var root = document.documentElement, data = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function n(x) { return Number(x || 0).toLocaleString("en-CA"); }
  function href(org) { return "/pass-it-on" + (org && /^rec[A-Za-z0-9]{14}$/.test(org) ? "?org=" + org : ""); }
  var BTN = "I passed it on! 💚";

  function bar(d) {
    var el = document.getElementById("pio"); if (!el) return;
    var total = d.total || 0, goal = d.goal || 1, pct = Math.min(100, Math.round((total / goal) * 100)), hit = total >= goal;
    var used = d.used ? '<p class="pio-small"><b>' + n(d.used) + "</b> used item" + (d.used === 1 ? "" : "s") + " passed on to a new home. Every used item passed on is one less thing in the landfill.</p>"
      : '<p class="pio-small">Every used item passed on is one less thing in the landfill.</p>';
    var jar = '<div class="pio-jar" role="progressbar" aria-valuemin="0" aria-valuemax="' + goal + '" aria-valuenow="' + Math.min(total, goal) + '" aria-label="' + esc(n(total) + " of " + n(goal) + " items") + '">' +
      '<div class="pio-fill" style="width:' + Math.max(pct, total ? 4 : 0) + '%"></div><span class="pio-sprout" style="left:' + Math.max(pct, 2) + '%" aria-hidden="true">' + (hit ? "🌳" : "🌱") + "</span></div>";
    var h = '<p class="pio-k">' + esc(d.name) + "</p>";
    if (d.status === "done") {
      h += '<p class="pio-big">Victoria passed on <b>' + n(total) + "</b> items this January, thank you! 💚</p>" + jar + used;
    } else if (d.status === "soon") {
      h += '<p class="pio-big">Starting January 1: let’s pass on <b>' + n(goal) + "</b> things to Victoria charities together.</p>";
    } else {
      h += hit
        ? '<p class="pio-big">🎉 We did it! <b>' + n(total) + "</b> items passed on, past our goal of " + n(goal) + ". Keep them coming!</p>"
        : '<p class="pio-big"><b>' + n(total) + "</b> of " + n(goal) + " items passed on this January</p>";
      h += jar + used + '<p class="pio-act"><a class="piobtn big" href="' + href() + '">' + BTN + '</a><span class="pio-how">Gave something to a Victoria charity this month? Add it to the goal.</span></p>';
    }
    el.innerHTML = h; el.hidden = false;
  }

  /* After a contact tap (cards.js calls PIO.prompt): one small note, once per charity per visit. */
  var asked = {}, toast = null;
  function prompt(org) {
    if (!data || data.status !== "live" || asked[org]) return;
    asked[org] = 1;
    if (toast) toast.remove();
    toast = document.createElement("div");
    toast.className = "piotoast"; toast.setAttribute("role", "status");
    toast.innerHTML = '<span>Passing this on? Add it to Victoria’s goal 💚</span><a class="piobtn" href="' + href(org) + '">Add it</a><button type="button" class="pio-x" aria-label="Close">×</button>';
    toast.querySelector(".pio-x").onclick = function () { toast.remove(); toast = null; };
    document.body.appendChild(toast);
    setTimeout(function () { if (toast) { toast.remove(); toast = null; } }, 15000);
  }

  window.PIO = { href: href, prompt: prompt, BTN: BTN };
  fetch("/api/campaign").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || d.status === "off") return;
    data = d;
    root.classList.add("pio-" + d.status); // pio-live shows the buttons; pio-done and pio-soon keep them hidden
    bar(d);
  }).catch(function () {});
})();
