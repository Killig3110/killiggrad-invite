/* /frame?u=<owner>&to=<token>: the owner's imported HTML design, filled in for one guest (lib/custom-render.ts).
   Only shown inside the invite's <iframe sandbox> (app/CustomFrame.tsx). Same access rule as the invite: a live
   signed guest link for that invite, or the owner logged in. Everything else gets 404.
   Its own CSP (layer 2 of 3, see lib/custom-html.ts): nothing may load except inline styles, Google Fonts, data:
   images and our Blob photos; no scripts at all; "sandbox" puts the document in an opaque origin even when it is
   opened directly, so it has no cookies, storage or access to the site. */
import { ownerActive } from "@/lib/accounts";
import { isOwner } from "@/lib/auth";
import { getInvite } from "@/lib/content";
import { getCustom } from "@/lib/custom-store";
import { renderCustom } from "@/lib/custom-render";
import { liveGuest } from "@/lib/guest-access";
import { verifyGuestToken } from "@/lib/guest-link";
import { MAIN_OWNER, ownerFromSegment } from "@/lib/owner";
import { canStore } from "@/lib/store";
import { getSession } from "@/lib/auth";
import { getShared } from "@/lib/shared-designs";

export const dynamic = "force-dynamic";

/** scripts = the design keeps its own JavaScript (main admin's choice): inline scripts may run, still with no network
    and inside the sandbox (opaque origin: no cookies, storage, or access to the site) */
const frameCsp = (scripts: boolean) =>
  [
    "default-src 'none'",
    "style-src 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com data:",
    // 'self' = the invite's own photos in public/ (photo fields such as {{anh_chan_dung}})
    "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com",
    "media-src https://*.public.blob.vercel-storage.com",
    scripts ? "script-src 'unsafe-inline'" : "script-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
    "frame-ancestors 'self'",
    `sandbox${scripts ? " allow-scripts" : ""} allow-popups allow-popups-to-escape-sandbox`,
  ].join("; ");

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/** ?shared=<id>: a gallery design (lib/shared-designs.ts), for logged-in accounts, filled with the viewer's own
    invite and a sample guest. Pending or rejected ones only for their author and the main admin; js=1 lets the main
    admin try a copy's JavaScript before approving it. */
async function sharedPreview(id: string, js: boolean) {
  const session = await getSession();
  const d = session && (await getShared(id));
  if (!session || !d || (d.status !== "approved" && !session.main && d.owner !== session.owner)) return notFound();
  const scripts = d.scripts && (d.status === "approved" ? d.js_approved || (js && session.main) : js && session.main);
  const invite = await getInvite(session.owner);
  const { body, scripts: kept } = await renderCustom(d.html, { prefix: "anh", name: "Tuấn" }, invite, session.owner, "", false, scripts);
  return page(body, kept);
}

function page(body: string, scripts: boolean) {
  return new Response(body, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": frameCsp(scripts),
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Robots-Tag": "noindex",
    },
  });
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  if (sp.get("shared")) return sharedPreview(sp.get("shared") ?? "", sp.get("js") === "1");
  const u = sp.get("u");
  const owner = u ? ownerFromSegment(u) : MAIN_OWNER;
  if (!owner || !(await ownerActive(owner))) return notFound();
  const to = sp.get("to") ?? "";
  const guest = await liveGuest(to ? verifyGuestToken(to, owner) : null, owner);
  const owns = await isOwner(owner);
  if (!guest && !owns) return notFound();
  const design = await getCustom(owner);
  // ?draft=1: the owner's preview on /admin/design (the version being edited, with a sample guest)
  const draft = owns && sp.get("draft") === "1";
  const html = draft ? design?.draft : design?.html;
  // A guest sees it only while it is turned on; the owner can always look (to check before turning it on)
  if (!design || !html || (!design.enabled && !owns)) return notFound();
  const scripts = draft ? design.draft_scripts : design.scripts;
  const invite = await getInvite(owner);
  const tracked = !!guest && "id" in guest && !!guest.id && canStore();
  const shown = draft ? { prefix: "anh", name: "Tuấn" } : guest;
  // Scripts only if still allowed (getCustom) and the JS scan passes again now (renderCustom); else none at all
  const { body, scripts: kept } = await renderCustom(html, shown, invite, owner, guest ? to : "", tracked, scripts);
  return page(body, kept);
}
