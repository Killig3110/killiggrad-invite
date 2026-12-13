/* A check-in photo, for the admin only: redirects to a link that expires after a minute (Supabase),
   or sends the file (local dev). ?raw=1 sends the bytes (the recap video). */
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { checkinPhoto } from "@/lib/store";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new NextResponse("Login required", { status: 401 });
  const { id } = await params;
  try {
    const p = await checkinPhoto(session.owner, Number(id), { raw: new URL(req.url).searchParams.get("raw") === "1" }); // another owner's photo reads as missing
    if (!p) return new NextResponse("Not found", { status: 404 });
    if ("url" in p) return NextResponse.redirect(p.url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
    return new NextResponse(new Uint8Array(p.bytes), { headers: { "Content-Type": p.type, "Cache-Control": "private, no-store" } });
  } catch {
    return new NextResponse("Error", { status: 502 });
  }
}
