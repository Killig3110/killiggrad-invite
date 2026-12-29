/* Check-in photo upload from the invite (signed guest links only, on the day of the ceremony).
   The browser shrinks the photo first; the file goes to a private storage bucket only the admin can see. */
import { NextResponse } from "next/server";
import { signal } from "@/lib/live";
import { notifyOwner } from "@/lib/push";
import { guestLabel } from "@/lib/guest";
import { isOwner } from "@/lib/auth";
import { ownerActive } from "@/lib/accounts";
import { MAIN_OWNER, ownerFromSegment } from "@/lib/owner";
import { checkinOpen } from "@/lib/checkin";
import { getInvite } from "@/lib/content";
import { verifyGuestToken } from "@/lib/guest-link";
import { allow } from "@/lib/rate-limit";
import { addCheckin, canStore, getGuest, isOpenLink, MAX_CHECKIN_BYTES } from "@/lib/store";

import type { CheckinError } from "@/lib/checkin";
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const fail = (error: CheckinError, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_CHECKIN_BYTES + 64 * 1024) return fail("tooBig", 413);
  if (!canStore()) return fail("noStore", 503);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("badPhoto");
  }
  const site = String(form.get("u") ?? "");
  const owner = site === MAIN_OWNER ? MAIN_OWNER : ownerFromSegment(site);
  const token = owner ? verifyGuestToken(String(form.get("to") ?? ""), owner) : null;
  if (!owner || !token) return fail("badLink", 403);
  const [invite, admin, active] = await Promise.all([getInvite(owner), isOwner(owner), ownerActive(owner)]);
  if (!active) return fail("badLink", 403);
  if (!admin && !checkinOpen(invite.event.start)) return fail("closed", 403);

  if (!(await allow("checkin", token.id))) return fail("slow", 429);

  const photo = form.get("photo");
  if (!(photo instanceof File) || !TYPES.includes(photo.type)) return fail("badPhoto");
  if (photo.size > MAX_CHECKIN_BYTES) return fail("tooBig", 413);
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (!looksLikeImage(bytes, photo.type)) return fail("badPhoto");

  try {
    const guest = await getGuest(token.id);
    if (!guest || guest.owner !== owner || (guest.link_v ?? 1) !== (token.v ?? 1) || isOpenLink(guest)) return fail("badLink", 403);
    await addCheckin(guest, bytes, photo.type, { caption: String(form.get("caption") ?? ""), shared: form.get("share") === "1" });
    signal(owner, ["day", "admin"]);
    if (!admin) notifyOwner(owner, "checkins", guestLabel({ prefix: guest.prefix, name: guest.name }), String(form.get("caption") ?? "").trim());
    return NextResponse.json({ ok: true });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return fail(m === "TOO_MANY" ? "tooMany" : m === "TOO_BIG" ? "tooBig" : "failed", m === "TOO_MANY" ? 429 : 500);
  }
}

/** Check the file's first bytes match its declared type (JPEG, PNG or WebP) */
function looksLikeImage(b: Uint8Array, type: string) {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
}
