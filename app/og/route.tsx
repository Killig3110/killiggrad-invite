import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { capitalize, initials } from "@/lib/invite";
import { getInvite } from "@/lib/content";
import { guestLabel, guestNameEn } from "@/lib/guest";
import { verifyGuestToken } from "@/lib/guest-link";
import { common, pickLang } from "@/lib/i18n";
import { buildView } from "@/lib/view";

// 1200×630 preview image shown when the link is pasted into Zalo/Messenger/Facebook, with the guest's name.
// One kraft-envelope style shared by all templates (?t=<template> leaves room for per-template styles later).
// ?lang=en (or a guest token that carries en) switches the words to English.
const font = (f: string) => readFile(join(process.cwd(), "assets", f));

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const to = sp.get("to") ?? "";
  const guest = to ? verifyGuestToken(to) : null;
  const lang = pickLang(sp.get("lang"), guest?.lang);
  const t = common[lang].og;
  const invite = await getInvite();
  const view = buildView(guest, invite, lang);
  const name = lang === "en" ? view.guest.label : capitalize(guestLabel(guest) || invite.fallbackGuest);
  const g = invite.graduate;
  const opts = (fonts: { name: string; data: Buffer; weight: 500 | 700 | 900 }[]) => ({
    width: 1200,
    height: 630,
    fonts: fonts.map((f) => ({ ...f, style: "normal" as const })),
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
  });

    // "Film roll" style: kraft envelope, handwritten name, postmark
    const [hand, disp, sans] = await Promise.all([font("DancingScript-Bold.ttf"), font("Fraunces-Black.ttf"), font("Inter-Medium.ttf")]);
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#2b221c", fontFamily: "Inter" }}>
          <div
            style={{
              width: 1040,
              height: 520,
              background: "#c4a172",
              borderRadius: 8,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
              transform: "rotate(-1.5deg)",
              boxShadow: "0 30px 60px rgba(0,0,0,.5)",
            }}
          >
            <div style={{ position: "absolute", top: 40, right: 50, width: 120, height: 146, background: "#fbf6ea", border: "6px dashed #c4a172", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Fraunces", fontSize: 44, color: "#a8402c", transform: "rotate(5deg)" }}>
              {initials(g.name)}
            </div>
            <div style={{ position: "absolute", top: 70, right: 190, width: 140, height: 140, borderRadius: 70, border: "3px solid rgba(60,40,30,.55)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: 20, color: "rgba(60,40,30,.65)", transform: "rotate(-14deg)" }}>
              <div style={{ display: "flex" }}>{`${view.date.day}.${view.date.month}`}</div>
              <div style={{ display: "flex" }}>{view.date.year}</div>
            </div>
            <div style={{ position: "absolute", top: 50, left: 60, display: "flex", fontFamily: "Fraunces", fontSize: 34, color: "#2a211b", letterSpacing: 2 }}>{t.heading}</div>
            <div style={{ display: "flex", fontSize: 30, color: "#5a4330", marginTop: 90 }}>{t.dear}</div>
            <div style={{ display: "flex", fontFamily: "Dancing", fontSize: name.length > 18 ? 92 : 120, color: "#2a211b", lineHeight: 1.1, textAlign: "center", padding: "0 40px" }}>{name}</div>
            <div style={{ display: "flex", fontSize: 28, color: "#3d2c20", marginTop: 18 }}>
              {t.line(g.shortName, view.guest.call, view.date.short)}
            </div>
          </div>
        </div>
      ),
      opts([
        { name: "Dancing", data: hand, weight: 700 },
        { name: "Fraunces", data: disp, weight: 900 },
        { name: "Inter", data: sans, weight: 500 },
      ]),
    );
}
