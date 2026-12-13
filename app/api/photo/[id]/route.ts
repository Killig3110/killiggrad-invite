/* A photo on the shared wall, for guests: ?to=<signed guest link>&u=<invite owner>. Only photos the guest chose to
   share and the owner approved, plus the guest's own photos (shown on the recap); redirects to a link that expires
   after a minute (Supabase), or sends the file (local dev). &raw=1 sends the bytes (the recap video's canvas). */
import { NextResponse } from "next/server";
import { guestOf } from "@/lib/guest-access";
import { checkinPhoto } from "@/lib/store";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const sp = new URL(req.url).searchParams;
  const g = await guestOf(sp.get("to"), sp.get("u") ?? "main");
  if (typeof g === "string") return new NextResponse("Not found", { status: 404 });
  const { id } = await params;
  try {
    const p = await checkinPhoto(g.owner, Number(id), { wallOnly: true, guestId: g.id, raw: sp.get("raw") === "1" });
    if (!p) return new NextResponse("Not found", { status: 404 });
    if ("url" in p) return NextResponse.redirect(p.url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
    return new NextResponse(new Uint8Array(p.bytes), { headers: { "Content-Type": p.type, "Cache-Control": "private, no-store" } });
  } catch {
    return new NextResponse("Error", { status: 502 });
  }
}
