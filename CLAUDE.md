# Victoria In Kind: working notes for Claude

Victoria In Kind (VictoriaInKind.ca) helps people in Victoria, BC find which charities need the items they want to give. Formerly Victoria Freebies: victoriafreebies.ca permanently redirects (308) to the same path on victoriainkind.ca. Keep victoriafreebies.ca renewed, and keep its mail working: its addresses still receive (forwarded to Lucas) but are never used to send. The GitHub repo and Vercel project are still named victoriafreebies.
Static site on Vercel; listings come from Airtable. The owner is Lucas. This repo is public: never put personal details here.

## Standing rules

**Privacy**
- Never put Lucas's personal email anywhere (site, emails, external services, commits). Public address: hello@victoriainkind.ca.
- Email: one Private Email mailbox, info@victoriainkind.ca, with aliases hello@ and lucas@. Outreach is sent from info@victoriainkind.ca (no separate Reply-To, so charities reply to info@), signed Lucas; Lucas's replies after that come from lucas@victoriainkind.ca. Never send from or sign with a victoriafreebies.ca address.

**Git and deploys**
- Work on a `claude/...` branch and open a PR. Merge only when Lucas says "merge".
- After a merge, check Vercel for a new production deployment (team team_t3lwgTVhosl6lYbBc0qZPv3u, project victoriafreebies). The GitHub webhook sometimes misses; if no production deploy appears, create one from github hayeslucas/victoriafreebies ref main, target production.
- GitHub access is `gh api` REST only (no `gh pr` etc).

**Charities and listings**
- Ask before adding a charity unless Lucas says "add" or "yes". Research one org per turn.
- Call them "charities", never "groups". Neutral, practical tone.
- Say specifically what a charity takes. Don't list what they can't take, except one "Not taken: ..." sentence in org notes when search needs it to exclude results.
- Case for support: one short sentence about who benefits. No program names. Sounds like something a donor wants to give to.
- Call-first and email-first listings show no address.
- Don't link charity forms. Ignore gift-card asks. Skip faith-based pregnancy centres.
- Item pages must not clutter the site.

**Social and graphics**
- Comment line: "So cool! 🙌 Anything left over after? Find a charity that needs it 💚 VictoriaInKind.ca"
- Share graphics go to charities as email attachments only, never posted online by us.
- Posts send people to VictoriaInKind.ca (or the charity's short link VictoriaInKind.ca/org/<short-name>) for drop-off details instead of listing them.

**People**
- Use they/them for anyone whose pronouns aren't stated.

## Airtable (base appgw8rdpxxxGmWG3)

Airtable is the source of truth for charities, listings and outreach status. The token lives in Vercel env vars, not here. The base is on a paid Airtable plan (Team), so record and API limits aren't a concern.

- **Organizations** tbl5P54dhVqE7yqZM: name fld2jjf0sa3qU5NFc, short name fld2Ze8WffnRgRx9f, phone fldUUNdANQuiEhaRU, public email fldNd2FXnHvq8x4Ev, address fldERugbFTWakgFLU, hours fldn9qsoJgjE793Jn, website fld8kMmJu0Y9s4RZm, drop-off instructions fldDYgz4NJJM44ziv (shown publicly on every listing), private notes fldkKxQ7Zyi2ooZOb, donate link fldHUMhogSdDRKrcP, contact email fldfpl1Pfa9tAGpbM, contact name fldq47Z3ax3wxNxjx.
  - **"You're listed" email**: after each new charity is listed, draft one in Lucas's Gmail to the charity's contact email; Lucas sends it from info@victoriainkind.ca. No tracking: the Listed email field (fld89IqWKjhRFt3Z3) is no longer used, so don't set it.
    - Template (subject "Your listing is live on Victoria In Kind"). No poster any more. Lucas adds his own signature, so end at "Thank you,":
      > Hello,
      >
      > <Charity> is now listed on Victoria In Kind.
      >
      > Your page: VictoriaInKind.ca/org/<short-name>
      > Listing: <listing title>
      > Drop-off: <how donors give, e.g. "Email first. Donors email <address> to say what they have before bringing anything in.">
      >
      > Please review your page. If any details are incorrect, or you would like to add, change or pause a listing, reply to this email and we will update it.
      >
      > Feel free to share your page on social media or with your supporters.
      >
      > Thank you,
- **Donation Listings** tblco5ktO1b8RHWdT: title fld3CrfSICeY5ohAE, org link fldkWSeFmAttZzkeq, drop-off fldjV2qVZHJQOuNil, wish list fldZyRvKY1UQN0a6s, items fldJhbzWV0Y4ftROz, case for support fld50E7eRJq2Vo82e, search words fldRQYxOcSWC7hPTp (note the lowercase c), expires fldUf929jkl9X2adv, featured until fldVfgkd8tr97CAjT.
  - Drop-off values: "Drop off during our hours: Donors can come any time you're open." / "Call first: Donors phone before coming in." / "Email first: Donors email before coming in."
- **Outreach Tracker** tblZc9B3ZVADqfwwQ: charity fldLL8n0YrqEczMVE, outreach status fldkqVrVQL9NAElfA, research flddv6KmqZP29iLxu, website fldv2hKntaQnescU7, next step fld9V1FGs6XT7bXQF, notes fld7bdAHC7tuZzZVV. Prospects being researched; listed charities are tracked in Organizations.
- **Campaign Donations** tblBwYSH7X0mFaVIY (January campaign: the bar's label is "Victoria’s January goal · Give it to someone who needs it."; it was called "Kind January" at first, and some Airtable automation names still say so): what was given fldd9RVjW6RaM4f8m (free text, e.g. "4 shirts, a couch"), charity link fld9F34o21bVhlYod, other charity fldeaGfycGwxzR4k7, small fldko23Rm7VjeiPoB, medium fldLbgWmrVUgxCTOW, big fldiAp6rbINYSh0m1, items fld7E2nFh78bgMnuJ (formula: small + medium + big; counts toward the goal), estimated lbs flddmWjFCqI4M1TRz (formula: 1/15/100 lb each; edit it to change weights), new or used fldYOQwefjvpaITHz, email fldx3GZ9hG6ZqApDE (private), business name fldpCtEn5aLOh020t (private; ask before featuring), counted fldBneWFPYLulUMcb, held because fldf9zBU7nkvc105q, needs a look fldeoFPARw30jvGZM (formula), submitted at fldhnGXkAWTsaPFoL. "Items total (backup, keep)" fld8ErwS0leJzz56D: the automation also writes the total here and the formulas fall back to it; don't delete it ("Size (old form)" was deleted). Shared with Reuse Partner reports (verification fldDjVFBusUhyBmhe, date given fldNzj0sG40rxID6k, reuse partner link). A row is on the January bar when Counted is ticked, verification isn't "Needs proof" or "Private record", and it was given Dec 31 – Jan 31 (date given if filled in, else submitted at); the "On the January bar" formula fldQXBOxOShXaSgk0 shows the same rule (its dates are typed in the formula: keep them in step with `api/_campaign.js`). Views "Businesses" and "January goal".
  - People report on our own page `/i-passed-it-on` ("Count your donation": `i-passed-it-on.html` + `give.js`; `?org=rec…` preselects the charity). Buttons say "Count it" (cards: "Gave here? Count it →"). `api/give.js` checks the report and posts it to the "Kind January: log a report" automation (env var AIRTABLE_GIVE_HOOK). Old `/pass-it-on` links redirect there (vercel.json redirect); the old Airtable form pagIe6WWt7R0TUpwq is no longer linked.
  - The form has Small (one thing: a shirt, book, toy) / Medium (a bag or box, chair, lamp) / Big (bed, couch, dresser) counters (+ and −); a bag of clothes or box of books counts as one medium, a "What did you give?" box, and an optional "I'm giving for a business" checkbox (business name; email then required). The goal counts items; the bar's landfill line shows estimated pounds. Unusual reports are held (Counted unticked, Held because filled in): more than 50 items, more than 3 big things, an odd description, the same report twice within an hour, or past 5 reports a day from one device (Postgres table `gives`: day, daily vid code, hash of the report; no details). Lucas approves by ticking Counted, or deletes the row. Thresholds are `hold` in `api/_campaign.js`. Weekly Summary shows "Reports waiting for a look". Never mention an "honour system" on the site. On the site, say "given" (not "passed on").
  - Campaign name, tagline, goal and dates are set only in `api/_campaign.js`; `/api/campaign` serves the cached totals (3 min) to `pio.js`. Never show individual submissions, only totals.
- **Reuse Partners** tblBPuW5edK3KlPPs: businesses that give (movers, junk removal, property managers...). Business fldfzhNj1vfR9DpH5, Status flde5ddNgDkZgzD5a (Prospect / Contacted / Partner / Paused / Not a fit), Code fldF6oT1GusXSSTuR (random, like name-x7k2; never put a real one in this repo), contact name fldcWANuX52IPa5wu, contact email fldK0FdgAPJjBmyLQ, phone fldOw3X2l2LbE3BSa, OK to name publicly? fldIromTEIRh4EIDv, partner since fldzjcPJcxYWUN4Bq, last contacted fldYkL1rgkEA47Xth, next step fldd3BL9trUEfSwWU, notes fld1Kezxy3z2FGqb5, Donations fldFb33tcwJ1XhCce (link to Campaign Donations), Report link fldZ2N8fSrK1WqHZF (formula), Verified items fldFl9p2xXkV7nGdx, Reports needing proof fldOCaoEs1ejsf0mV, Tier fldMO2Dzxy8YQwL4w (Reuse Partner / Community Champion 25+ / Landfill Hero 100+, verified items only).
  - Partners report on `/report/<code>` (`report.html` + `report.js` → `api/report.js`, works all year). The code must match a row with Status = Partner; change the Code to shut off a leaked link (Paused also stops it). Reports go to the "Reuse Partners: log a report" automation (AIRTABLE_PARTNER_HOOK) → Campaign Donations row linked to the partner, Verification = Needs proof, Date given, Reported by, Business name (so "Email me: business donation" emails hello@). Holds: `PARTNER_HOLD` in `api/report.js`.
  - Verification fldDjVFBusUhyBmhe on Campaign Donations: Needs proof / Photo received / Partner confirmed / Charity confirmed / Private record. Only the last three confirmed values count toward tiers or the January bar (`api/_campaign.js` skips Needs proof and Private record). Partners email a photo to info@; set Photo received (attach it in Photo fldDP1ToOJIaCMr19). Private record = kept for reference only: never counted or shown publicly.
  - `/partners` (`partners.html` + `/api/report?list=partners`) lists names only, for Status = Partner with OK to name publicly? ticked. Ask Lucas before ticking it for anyone.
- **Weekly Summary** tbl9KUhYgEo3RWKiQ: week of fldrbBYAoJPobRCua, searches fldmGwkONYXdyhQmJ, no-result searches fldNBX354nV7Zcglq, clicks fldOcHY4kJxNSl7US, top searches fldjaNqTPNyLjsOcG, searches with no results fldq8ACvUPo0x5M0J, clicks per charity fldDLvtifgUom3XPB, charities clicked fldGMEUH0raMgojcd, all searches fldgovn42tCA8yseI (every search that week with its count: the permanent backup of the search log). Kind January columns: campaign items so far fldaZzceCQqFW0D2T, used items so far fldmGrajXdWBF9AUk, lbs so far fld2NIV76CSojSFKR, reports waiting for a look fldkIiPl66ignBLS4. One row per week, added Mondays by `api/weekly-summary.js`.
- Raw search and click logs are in Postgres (Neon via Vercel, `DATABASE_URL`), not Airtable: tables `searches` (at, query, results, charities, place), `clicks` (at, org_id, action, place) and `pageviews` (at, day, path, ref, vid: the site's own visit count from `/pv.js` → `/api/pv`; vid is a daily-changing code, never an IP). Weekly Summary also gets Visitors, Page views and Top referrers from it; weeks up to Dec 27, 2026 were copied from Vercel Web Analytics, which only keeps 31 days on Hobby. The old Airtable Searches and Clicks tables were moved there and emptied. To read recent searches (for tuning search or the search check): `curl -H "Authorization: Bearer $STATS_KEY" "https://victoriainkind.ca/api/search-stats?hours=48"`. The key is in the prompt of Lucas's scheduled task "VIK · Search check" (read it with get_trigger); never put it in the repo. Lucas can also browse the data in the Neon console (Vercel → Storage → victoriainkind-logs → Open in Neon → Postgres database → Tables or SQL Editor).
- Automations must be turned on by Lucas in the Airtable UI.
- Automations:
  - Log weekly summary (wflMZUD1y6ujUKCNq): webhook from `api/weekly-summary.js` (AIRTABLE_SUMMARY_HOOK) → row in Weekly Summary (also visitors, page views, top referrers, and during the campaign the items, used items and estimated lbs so far plus reports waiting for a look).
  - Reuse Partners: log a report (wflkVcdJauaJVxZUJ): webhook from `api/report.js` (AIRTABLE_PARTNER_HOOK) → Campaign Donations row linked to the partner, Verification Needs proof.
  - Kind January: log a report (wflHHM9Ruz4PF3HU8): webhook from `api/give.js` (AIRTABLE_GIVE_HOOK) → Campaign Donations row, linked to the charity when one was picked; Counted ticked unless the report was held.
  - Email me: business donation (wflgf5JOnZUtbQK7g): Campaign Donations row with a business name → email to hello@.
  - Campaign donation: tick Counted (wfl5xH4yknkhu56zr): was for the old Airtable form. Must stay OFF: it would tick held reports.
  - Log a search (wfloZ7CxWd6e0cmrj) and Log a click (wflRmpVcApbTauZhE): retired (logs go to Postgres); turn off.
  - Charity listed (wflbIEw9O5KzaPLzZ): OFF and no longer needed (Airtable can't email non-collaborators; "you're listed" emails are drafted by hand).
  - Email me: new donation request (wflCZvYJsOsQicfhM): new Submission Intake row → email to hello@.
  - Approved submission (wflTuWZH67KPxKsDt): Submission Intake approved → finds/creates the charity and a live listing.
  - Email me: listing update submitted (wfltHno2ZbS9MoyWG): new Updates row → email to hello@.
  - Update form (wflvG4HBQum5Bfkhd): Updates "filled" → listing Resolved; "still needed" → Last Confirmed today.

## Code map

- `index.html`: home page and search. Search rules: SYN (true synonyms), KINDOF (one-way "is a kind of"), COMP (glue multi-word phrases), CATOF, BROAD, STOP, NAMESTOP, GARDENW, PETW; excludes()/unwanted() read "No…/Not…" sentences; score().
- Vercel Hobby allows at most 12 functions (files in `api/` not starting with `_`). There are 12 now: fold new endpoints into an existing one instead of adding files.
- Vercel Hobby allows 12 functions (files in `api/` not starting with `_`); there are 10. Add to an existing function rather than a new file. The three logs share `api/log.js` (`?t=search|click|pv`, code in `api/_log-*.js`); vercel.json rewrites `/api/search`, `/api/click` and `/api/pv` to it, so pages still call those addresses. After every merge, check the Vercel production deployment is READY, not just the page.
- `cards.js`: listing cards (shared with org pages). `org.html` + `org.js`: charity pages. `api/`: Vercel functions (listings, orgpage with short-link redirects, itempage, sitemap). `api/_seo.js` slug() must match cards.js slug().
- Test search locally: `python3 -m http.server`, route `/api/listings` to a saved copy of the live JSON with Playwright (pre-installed; don't reinstall).
- When tuning search, run the recent queries from the Searches table on both main and the branch, and ship only if every changed result is an intended fix. A wrong result is worse than none: glue misleading phrases with COMP ("air conditioner" isn't hair conditioner, "stuffed animals" aren't pets, "deck boards" aren't board games).

## How Lucas likes to work

- One chat per kind of job: VF · Listings, VF · Site & search (search logic, bugs, merges), VF · Page design (how pages look and read), VF · Outreach, VF · Social, VF · Growth & media, and VF · Everything else for quick questions, setup (DNS, email, accounts) and anything that fits nowhere else.
- End a chat with a short handoff note (done / pending) to paste into the next one.
