/* Check-in photo upload from the invite (signed guest links only, on the day of the ceremony).
   The browser shrinks the photo first; the file goes to a private storage bucket only the admin can see. */
import { NextResponse } from "next/server";
import { isAdminOf } from "@/lib/auth";
import { checkinOpen } from "@/lib/checkin";
import { getInvite } from "@/lib/content";
import { tokenGuestId, verifyGuestToken } from "@/lib/guest-link";
import { addCheckin, canStore, getGuest, MAX_CHECKIN_BYTES } from "@/lib/store";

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
  const to = String(form.get("to") ?? "");
  let guest;
  try {
    guest = await getGuest(tokenGuestId(to));
  } catch {
    return fail("failed", 500);
  }
  if (!guest || verifyGuestToken(to, guest.owner)?.id !== guest.id) return fail("badLink", 403);
  const [invite, admin] = await Promise.all([getInvite(guest.owner), isAdminOf(guest.owner)]);
  if (!admin && !checkinOpen(invite.event.start)) return fail("closed", 403);

  const photo = form.get("photo");
  if (!(photo instanceof File) || !TYPES.includes(photo.type)) return fail("badPhoto");
  if (photo.size > MAX_CHECKIN_BYTES) return fail("tooBig", 413);
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (!looksLikeImage(bytes, photo.type)) return fail("badPhoto");

  try {
    await addCheckin(guest.id, bytes, photo.type);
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
