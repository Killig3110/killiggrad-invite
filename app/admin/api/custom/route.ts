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
import { getInvite } from "@/lib/content";
import { anonymize, createShared, deleteShared, getShared, jsApprovedFor, jsSignature, reviewShared, type SharedStatus } from "@/lib/shared-designs";

type Body = { op?: string; html?: unknown; name?: unknown; enabled?: unknown; scripts?: unknown; id?: unknown; title?: unknown; author?: unknown; status?: unknown; js?: unknown };
const text = (v: unknown, max: number) => (typeof v === "string" ? v.normalize("NFC").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");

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
  const allowed = await scriptsAllowed(owner);
  /* Clean with JavaScript only if asked, and the account may keep JS ("Allow JS") or this is exactly code the main
     admin approved in the shared gallery; the JS scan must pass either way. Otherwise the script-free version. */
  const clean = async (h: string) => {
    if (body.scripts !== true) return cleanCustomHtml(h);
    const c = cleanCustomHtml(h, { scripts: true });
    if (!c.scripts || allowed || (await jsApprovedFor(c.html))) return c;
    return { ...cleanCustomHtml(h), js: c.js };
  };
  if ((body.op === "check" || body.op === "save" || body.op === "draft") && (!html.trim() || new TextEncoder().encode(html).length > MAX_CUSTOM_BYTES)) return fail(html.trim() ? "tooBig" : "empty");

  if (body.op === "check") {
    // Report from safe mode (what keeping JS adds back is the scripts themselves); html in the mode it ended up in:
    // with JS only if asked, allowed and the scan (lib/js-scan.ts) found nothing blocking
    const safe = cleanCustomHtml(html);
    const asked = body.scripts === true ? await clean(html) : safe;
    return NextResponse.json({ ok: true, removed: safe.removed, externalImages: safe.externalImages, html: asked.html, scripts: asked.scripts, js: asked.js ?? null });
  }
  if (!canStore()) return fail("noStore", 503);
  try {
    if (body.op === "draft") {
      const c = await clean(html);
      await saveDraft(owner, c.html, c.scripts);
      return NextResponse.json({ ok: true });
    }
    if (body.op === "save") {
      const c = await clean(html);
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
    /* ---------- Shared gallery (lib/shared-designs.ts) ---------- */
    if (body.op === "share") {
      const design = await getCustom(owner);
      if (!design?.html) return fail("none", 404);
      const keep = body.scripts === true && design.scripts;
      const copy = anonymize(design.html, await getInvite(owner), [session.name, owner], keep);
      const info = await createShared({ owner, author: text(body.author, 60) || session.name, title: text(body.title, 80) || design.name || "Mẫu thiệp", html: copy, scripts: keep && jsSignature(copy) !== "" });
      return NextResponse.json({ ok: true, shared: info });
    }
    if (body.op === "unshare") {
      await deleteShared(text(body.id, 24), session.main ? null : owner);
      return NextResponse.json({ ok: true });
    }
    if (body.op === "review") {
      if (!session.main) return fail("login", 403);
      const status = (["approved", "rejected", "pending"] as SharedStatus[]).find((x) => x === body.status);
      if (!status) return fail("badRequest");
      await reviewShared(text(body.id, 24), status, body.js === true);
      return NextResponse.json({ ok: true });
    }
    if (body.op === "use") {
      const d = await getShared(text(body.id, 24));
      if (!d || d.status !== "approved") return fail("none", 404);
      // JavaScript comes along only if the main admin approved it (or this account may keep JS anyway)
      const withJs = d.scripts && (d.js_approved || allowed);
      const c = cleanCustomHtml(d.html, { scripts: withJs });
      return NextResponse.json({ ok: true, html: c.html, scripts: c.scripts, title: d.title, author: d.author });
    }
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (["tooMany", "notFound", "noStore"].includes(m)) return fail(m, m === "notFound" ? 404 : 400);
    return fail(/PGRST205|42P01/.test(m) ? "noTable" : "storeError", 500);
  }
  return fail("badRequest");
}
