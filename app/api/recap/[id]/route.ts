/* A recap photo (after the ceremony, lib/recap.ts): ?to=<signed guest link>&u=<invite owner>, or the logged-in
   owner without a link. Guests get it only while their invite shows the recap, and never a hidden photo.
   Redirects to a Supabase link that expires after an hour, or sends the file (local dev, or &raw=1 for the video). */
import { NextResponse } from "next/server";
import { guestOf } from "@/lib/guest-access";
import { isOwner } from "@/lib/auth";
import { getInvite } from "@/lib/content";
import { MAIN_OWNER, ownerFromSegment } from "@/lib/owner";
import { isRecapId, recapActive } from "@/lib/recap";
import { recapFile } from "@/lib/store";

const notFound = () => new NextResponse("Not found", { status: 404 });

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const sp = new URL(req.url).searchParams;
  const { id } = await params;
  if (!isRecapId(id)) return notFound();
  const site = sp.get("u") ?? MAIN_OWNER;
  const owner = site === MAIN_OWNER ? MAIN_OWNER : ownerFromSegment(site);
  if (!owner) return notFound();
  try {
    const admin = await isOwner(owner);
    if (!admin) {
      const g = await guestOf(sp.get("to"), owner);
      if (typeof g === "string") return notFound();
    }
    const invite = await getInvite(owner);
    const photo = invite.recap.photos.find((p) => p.id === id);
    if (!photo || (!admin && (photo.hidden || !recapActive(invite.recap, invite.event.start)))) return notFound();
    const f = await recapFile(owner, photo.path, sp.get("raw") === "1");
    if (!f) return notFound();
    if ("url" in f) return NextResponse.redirect(f.url, { status: 302, headers: { "Cache-Control": "private, max-age=3000" } });
    return new NextResponse(new Uint8Array(f.bytes), { headers: { "Content-Type": f.type, "Cache-Control": "private, max-age=3000" } });
  } catch {
    return new NextResponse("Error", { status: 502 });
  }
}
