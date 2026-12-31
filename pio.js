/* January goal: the progress bar (#pio on the home page), the "Count it" buttons (.piobtn) and the
   gentle prompt after someone taps a charity's Directions, Call, Email or Website link.
   Name, goal and dates come from /api/campaign (set in api/_campaign.js), a total cached for a few minutes. */
(function () {
  "use strict";
  var root = document.documentElement, data = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function n(x) { return Number(x || 0).toLocaleString("en-CA"); }
  function href(org) { return "/i-passed-it-on" + (org && /^rec[A-Za-z0-9]{14}$/.test(org) ? "?org=" + org : ""); }
  var BTN = 'Count my donation <span aria-hidden="true">→</span>';

  function bar(d) {
    var el = document.getElementById("pio"); if (!el) return;
    var total = d.total || 0, goal = d.goal || 1, pct = Math.min(100, Math.round((total / goal) * 100)), hit = total >= goal;
    // Estimated pounds (Airtable works it out from each report's size), so a bed counts for more than a book here.
    var used = '<p class="pio-small">' + (d.lbs ? "About <b>" + n(d.lbs) + " lbs</b> kept out of the landfill" + (d.used ? ", with <b>" + n(d.used) + "</b> used item" + (d.used === 1 ? "" : "s") + " given a second home." : ".")
      : "Every used item given is one less thing in the landfill.") + "</p>";
    // The percent sits inside the fill once it's wide enough to hold it.
    var jar = '<div class="pio-jar" role="progressbar" aria-valuemin="0" aria-valuemax="' + goal + '" aria-valuenow="' + Math.min(total, goal) + '" aria-label="' + esc(n(total) + " of " + n(goal) + " items") + '">' +
      '<div class="pio-fill" style="width:' + Math.max(pct, total ? 3 : 0) + '%">' + (pct >= 12 ? '<span class="pio-pct">' + pct + "%</span>" : "") + "</div>" +
      '<span class="pio-tick" style="left:33.333%"></span><span class="pio-tick" style="left:66.667%"></span></div>' +
      // Milestones at a third, two thirds and the goal (100, 200, 300 for a 300-item goal); passed ones turn gold.
      '<div class="pio-miles" aria-hidden="true">' + [1, 2, 3].map(function (k) {
        var m = Math.round((goal * k) / 3);
        return '<span style="left:' + ((k * 100) / 3).toFixed(3) + '%"' + (total >= m ? ' class="hit"' : "") + ">" + n(m) + "</span>";
      }).join("") + "</div>";
    var h = '<p class="pio-k">' + esc(d.name) + (d.tagline ? '<span class="pio-tag"> · ' + esc(d.tagline) + "</span>" : "") + "</p>";
    if (d.status === "done") {
      h += '<p class="pio-big">Victoria gave <b>' + n(total) + "</b> items this January, thank you! 💚</p>" + jar + used;
    } else if (d.status === "soon") {
      h += '<p class="pio-big">Starting January 1: let’s give <b>' + n(goal) + "</b> things to Victoria charities together.</p>";
    } else {
      h += hit
        ? '<p class="pio-big">🎉 We did it! <b>' + n(total) + "</b> items given, past our goal of " + n(goal) + ". Keep them coming!</p>"
        : '<p class="pio-big"><b>' + n(total) + "</b> of " + n(goal) + " items given so far</p>";
      // No landfill line while the campaign runs (too much text around the button); it comes back in the thank-you at the end.
      h += jar + '<p class="pio-act"><a class="piobtn big" href="' + href() + '">' + BTN + '</a><span class="pio-how">Gave to a Victoria charity this month? Add it to the ' + n(goal) + '-item goal. Takes 30 seconds.</span></p>';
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
    toast.innerHTML = '<span>Giving this away? Count it toward Victoria’s ' + n(data.goal) + '-item goal 💚</span><a class="piobtn" href="' + href(org) + '">Count it <span aria-hidden="true">→</span></a><button type="button" class="pio-x" aria-label="Close">×</button>';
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
