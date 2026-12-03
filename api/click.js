// POST /api/click  { org, action, where }
// Counts taps on a charity's contact details (Directions, Call, Email, Website): a sign someone is on their way
// to donate. Saves a row to the Clicks table in Airtable through the "Log a click" automation's webhook
// (AIRTABLE_CLICK_HOOK in Vercel). Nothing about the person is sent: only which charity and which button.
const ACTIONS = ["Directions", "Call", "Email", "Website"];
const WHERE = ["Search", "Charity page", "Map"];

const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  const hook = process.env.AIRTABLE_CLICK_HOOK;
  let b = null;
  try { b = JSON.parse(await request.text()); } catch (e) { /* ignore */ }
  const org = String((b && b.org) || "");
  if (!hook || !/^rec[A-Za-z0-9]{14}$/.test(org) || ACTIONS.indexOf(b.action) < 0) return done();
  try {
    await fetch(hook, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ org, action: b.action, where: WHERE.indexOf(b.where) > -1 ? b.where : "Search" }),
    });
  } catch (e) { /* logging must never break anything */ }
  return done();
}
