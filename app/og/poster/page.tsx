import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { isOwner } from "@/lib/auth";
import { getInvite } from "@/lib/content";
import { verifyGuestToken } from "@/lib/guest-link";
import { liveGuest } from "@/lib/guest-access";
import { pickLang } from "@/lib/i18n";
import { buildView } from "@/lib/view";
import { normalizeTemplateId } from "@/lib/templates-meta";
import { MAIN_OWNER, invitePath, ownerFromSegment } from "@/lib/owner";
import { siteUrl } from "@/lib/site";
import ShotHelper from "@/app/ShotHelper";
import Poster, { posterIds } from "./Poster";

/* /og/poster?to=<token>&t=<template>&lang=&u=: the compact 9:16 invitation (540 × 960, drawn at 2x = 1080 × 1920) of
   one guest, in their template, with a QR code to their own link. Real HTML and CSS with each template's own fonts,
   so it keeps the template's look; the admin "Export" dialog loads it in a hidden iframe and app/ShotHelper.tsx
   turns it into an image. Owner only, never indexed or cached. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Poster", robots: { index: false, follow: false } };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const p = await searchParams;
  const u = one(p.u);
  const owner = u ? ownerFromSegment(u) : MAIN_OWNER;
  if (!owner || !(await isOwner(owner))) notFound();
  const to = one(p.to);
  const guest = await liveGuest(to ? verifyGuestToken(to, owner) : null, owner);
  if (!guest) notFound();
  const invite = await getInvite(owner);
  const lang = pickLang(one(p.lang), guest.lang);
  const view = buildView(guest, invite, lang, owner);
  const asked = normalizeTemplateId(one(p.t) || guest.template || undefined) ?? "";
  const id = posterIds.includes(asked) ? asked : posterIds.includes(invite.template) ? invite.template : "film";
  // The same link the admin page copies for this guest
  const link = new URL(invitePath(owner), siteUrl);
  link.searchParams.set("to", to);
  const qr = await QRCode.toDataURL(link.toString(), { errorCorrectionLevel: "H", margin: 1, width: 480, color: { dark: "#000000", light: "#ffffff" } });
  return (
    <>
      <style>{"html,body{margin:0;padding:0;width:540px;height:960px;overflow:hidden;background:#000}"}</style>
      <Poster id={id} view={view} qr={qr} />
      <ShotHelper />
    </>
  );
}
