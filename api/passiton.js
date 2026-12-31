// GET /pass-it-on?org=recXXXXXXXXXXXXXX  (vercel.json rewrites it here)
// Old address from the first days of the campaign: links already shared still land on the "Count your donation" page.
export async function GET(req) {
  const org = new URL(req.url).searchParams.get("org") || "";
  const to = "/i-passed-it-on" + (/^rec[A-Za-z0-9]{14}$/.test(org) ? "?org=" + org : "");
  return new Response(null, { status: 308, headers: { Location: to } });
}
