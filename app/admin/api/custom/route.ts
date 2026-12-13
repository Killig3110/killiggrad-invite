/* Imported HTML design (admin, login required): check = clean a file and report what was removed, without saving;
   draft = store the version being edited (for the preview at /frame?draft=1); save = clean again and store;
   toggle = show it to guests or not; delete. scripts = keep the file's JavaScript (main admin only). A route instead of a server action
   because a design with inline images can be a few MB (server actions stop at 1 MB). The HTML is never trusted from
   the browser: whatever comes in is cleaned here again (lib/custom-html.ts). */
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { cleanCustomHtml, MAX_CUSTOM_BYTES } from "@/lib/custom-html";
import { deleteCustom, getCustom, saveCustom, saveDraft, scriptsAllowed, setCustomOn } from "@/lib/custom-store";
import { canStore } from "@/lib/store";

type Body = { op?: string; html?: unknown; name?: unknown; enabled?: unknown; scripts?: unknown };

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return fail("login", 401);
  // Same-site check on top of the SameSite=Lax session cookie
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) return fail("origin", 403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_CUSTOM_BYTES + 64 * 1024) return fail("tooBig", 413);
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return fail("badRequest");
  }
  const owner = session.owner;
  const html = typeof body.html === "string" ? body.html : "";
  const scripts = body.scripts === true && (await scriptsAllowed(owner));
  if ((body.op === "check" || body.op === "save" || body.op === "draft") && (!html.trim() || new TextEncoder().encode(html).length > MAX_CUSTOM_BYTES)) return fail(html.trim() ? "tooBig" : "empty");

  if (body.op === "check") {
    // Report from safe mode (what keeping JS adds back is the scripts themselves); html in the mode it ended up in:
    // with JS only if asked, allowed and the scan (lib/js-scan.ts) found nothing blocking
    const safe = cleanCustomHtml(html);
    const asked = scripts ? cleanCustomHtml(html, { scripts }) : safe;
    return NextResponse.json({ ok: true, removed: safe.removed, externalImages: safe.externalImages, html: asked.html, scripts: asked.scripts, js: asked.js ?? null });
  }
  if (!canStore()) return fail("noStore", 503);
  try {
    if (body.op === "draft") {
      const c = cleanCustomHtml(html, { scripts });
      await saveDraft(owner, c.html, c.scripts);
      return NextResponse.json({ ok: true });
    }
    if (body.op === "save") {
      const c = cleanCustomHtml(html, { scripts });
      await saveCustom(owner, { html: c.html, enabled: body.enabled === true, scripts: c.scripts, name: typeof body.name === "string" ? body.name : "" });
      return NextResponse.json({ ok: true });
    }
    if (body.op === "toggle") {
      if (!(await getCustom(owner))) return fail("none", 404);
      await setCustomOn(owner, body.enabled === true);
      return NextResponse.json({ ok: true, enabled: body.enabled === true });
    }
    if (body.op === "delete") {
      await deleteCustom(owner);
      return NextResponse.json({ ok: true });
    }
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return fail(/PGRST205|42P01/.test(m) ? "noTable" : "storeError", 500);
  }
  return fail("badRequest");
}
