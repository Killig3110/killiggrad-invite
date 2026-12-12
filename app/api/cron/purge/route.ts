/* Daily Vercel Cron (vercel.json): delete for good the accounts whose 3 days to restore are over (lib/purge.ts).
   Vercel sends "Authorization: Bearer <CRON_SECRET>"; without CRON_SECRET set the route does nothing. */
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { purgeDueAccounts } from "@/lib/purge";
import { canStore } from "@/lib/store";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canStore()) return NextResponse.json({ purged: [] });
  return NextResponse.json({ purged: await purgeDueAccounts() });
}
