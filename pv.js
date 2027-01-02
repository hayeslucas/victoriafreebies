// Counts one page view per page load for the site's own weekly visitor numbers (api/_log-pv.js).
// Sends only the page path and the referring website's name. No cookies, nothing stored in the browser.
(function () {
  try {
    if (!/(^|\.)victoriainkind\.ca$/.test(location.hostname)) return; // not previews or local testing
    var r = "";
    try { var h = new URL(document.referrer).hostname; if (h && h !== location.hostname) r = h; } catch (e) {}
    var body = JSON.stringify({ p: location.pathname, r: r });
    if (!(navigator.sendBeacon && navigator.sendBeacon("/api/pv", new Blob([body], { type: "application/json" }))))
      fetch("/api/pv", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true });
  } catch (e) {}
})();
