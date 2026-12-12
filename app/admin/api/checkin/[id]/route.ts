/* A check-in photo, for the admin only: redirects to a link that expires after a minute (Supabase),
   or sends the file (local dev). */
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { checkinPhoto } from "@/lib/store";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me) return new NextResponse("Login required", { status: 401 });
  const { id } = await params;
  try {
    const p = await checkinPhoto(me.id, Number(id));
    if (!p) return new NextResponse("Not found", { status: 404 });
    if ("url" in p) return NextResponse.redirect(p.url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
    return new NextResponse(new Uint8Array(p.bytes), { headers: { "Content-Type": p.type, "Cache-Control": "private, no-store" } });
  } catch {
    return new NextResponse("Error", { status: 502 });
  }
}
