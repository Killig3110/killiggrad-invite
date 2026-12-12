import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { capitalize, initials } from "@/lib/invite";
import { getInvite } from "@/lib/content";
import { guestLabel, guestNameEn } from "@/lib/guest";
import { verifyGuestToken } from "@/lib/guest-link";
import { liveGuest } from "@/lib/guest-access";
import { common, pickLang } from "@/lib/i18n";
import { buildView } from "@/lib/view";
import { normalizeTemplateId } from "@/lib/templates-meta";
import { ogStyles, type OgCtx } from "./styles";
import { ownerActive } from "@/lib/accounts";
import { MAIN_OWNER, ownerFromSegment } from "@/lib/owner";
import { isAdmin } from "@/lib/auth";

/* Drawing an image is costly on the free plan, so only the canonical form of a URL is drawn and cached by the CDN:
   unknown parameters, an unknown template or a link that no longer works send a redirect to the clean URL instead
   (so random query strings can't skip the cache), and the large ?scale=2|3 export needs an admin login. */
const KNOWN = new Set(["u", "to", "lang", "t", "scale"]);

// 1200×630 preview image shown when the link is pasted into Zalo/Messenger/Facebook, with the guest's name.
// Each template has its own design (?t=<template>, see styles.tsx); the portrait is drawn when it can be loaded.
// ?lang=en (or a guest token that carries en) switches the words to English. ?u=<username> = a friend's invite.
const font = (f: string) => readFile(join(process.cwd(), "assets", f));

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const u = sp.get("u");
  const owner = u ? ownerFromSegment(u) : MAIN_OWNER;
  if (!owner || !(await ownerActive(owner))) return new Response("Not found", { status: 404 });
  const to = sp.get("to") ?? "";
  const guest = await liveGuest(to ? verifyGuestToken(to, owner) : null, owner);
  const scale = Math.min(3, Math.max(1, Math.round(Number(sp.get("scale")) || 1)));
  const admin = scale > 1 && (await isAdmin());
  if (scale > 1 && !admin) return new Response("Login required", { status: 401 });
  // Keep a parameter only if it is known, given once and does something; otherwise redirect to the URL without it
  const keep = (k: string, v: string) => {
    if (!KNOWN.has(k) || sp.getAll(k).length > 1) return false;
    if (v === "") return true; // harmless, and the admin page sometimes sends an empty t
    if (k === "to") return !!guest;
    if (k === "t") return !!ogStyles[normalizeTemplateId(v) ?? ""];
    if (k === "lang") return v === "en" || v === "vi";
    if (k === "scale") return scale > 1 && v === String(scale);
    return true;
  };
  const kept = [...sp].filter(([k, v]) => keep(k, v));
  if (kept.length !== [...sp].length) {
    const dest = new URL(req.url);
    dest.search = new URLSearchParams(kept).toString();
    return Response.redirect(dest.toString(), 308);
  }
  const lang = pickLang(sp.get("lang"), guest?.lang);
  const t = common[lang].og;
  const invite = await getInvite(owner);
  const view = buildView(guest, invite, lang, owner);
  const name = lang === "en" ? view.guest.label : capitalize(guestLabel(guest) || invite.fallbackGuest);
  const g = invite.graduate;
  const id = normalizeTemplateId(sp.get("t") ?? undefined);
  const style = ogStyles[id && ogStyles[id] ? id : invite.template] ?? ogStyles.film;
  const [fonts, photo] = await Promise.all([loadFonts(), loadPhoto(invite.photos.portrait.src)]);
  const ctx: OgCtx = {
    lang,
    name,
    heading: t.heading,
    dear: t.dear,
    line: t.line(g.shortName, view.guest.call, view.date.short),
    host: g.shortName,
    initials: initials(g.name),
    date: { day: view.date.day, month: view.date.month, year: view.date.year, short: view.date.short, time: view.date.time },
    venue: invite.event.venue,
    photo,
  };
  // ?scale=2|3: the same design drawn bigger, for downloading/printing the card (admin "Export", login checked above)
  const body =
    scale === 1 ? (
      style(ctx)
    ) : (
      <div style={{ display: "flex", width: 1200 * scale, height: 630 * scale }}>
        <div style={{ display: "flex", width: 1200, height: 630, transform: `scale(${scale})`, transformOrigin: "top left" }}>{style(ctx)}</div>
      </div>
    );
  return new ImageResponse(body, {
    width: 1200 * scale,
    height: 630 * scale,
    fonts,
    headers: { "Cache-Control": admin ? "private, no-store" : "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
  });
}

async function loadFonts() {
  const list = [
    ["Dancing", "DancingScript-Bold.ttf", 700],
    ["Fraunces", "Fraunces-Black.ttf", 900],
    ["Inter", "Inter-Medium.ttf", 500],
    ["Mono", "JetBrainsMono-Bold.ttf", 700],
    ["Baloo", "Baloo2-ExtraBold.ttf", 800],
  ] as const;
  return Promise.all(list.map(async ([name, file, weight]) => ({ name, data: await font(file), weight, style: "normal" as const })));
}

/** The portrait as something satori can draw: a data URL for files in public/, or the Blob URL fetched with a short timeout. */
async function loadPhoto(src: string): Promise<string | null> {
  if (!src) return null;
  try {
    if (src.startsWith("/")) {
      if (src.includes("..")) return null;
      const buf = await readFile(join(process.cwd(), "public", src));
      const type = src.endsWith(".png") ? "image/png" : "image/jpeg";
      return `data:${type};base64,${buf.toString("base64")}`;
    }
    const res = await fetch(src, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "image/jpeg";
    if (!/^image\/(jpeg|png)/.test(type)) return null; // satori can't draw webp
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}
