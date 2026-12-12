/* Live updates, server side: which Supabase Realtime channels a page may listen on, and signal() to send a tiny
   "ping" on them after something changed (through Realtime's REST broadcast endpoint, with the secret key).
   Channel names are sha256(salt | kind | owner | guest) where the salt lives in the rt_salt table that only the
   server can read, so nobody can listen to (or spam) an invite's channels without being given the name by a page.
   No live updates (pages simply keep polling) when Supabase or SUPABASE_PUBLISHABLE_KEY isn't set up. */
import "server-only";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { hasSupabase, headers, rest, supabaseUrl } from "./store";
import type { LiveConfig, LiveKind } from "./live-types";

let cached: string | null = null;
let pending: Promise<string | null> | null = null;
let failedAt = 0;

/** The salt, read once per server instance (a failed read is retried after a minute) */
async function getSalt(): Promise<string | null> {
  if (cached) return cached;
  if (Date.now() - failedAt < 60_000) return null;
  pending ??= rest<{ salt: string }[]>("GET", "rt_salt?select=salt&id=eq.1")
    .then((r) => r?.[0]?.salt || null)
    .catch(() => null)
    .then((v) => {
      pending = null;
      if (v) cached = v;
      else failedAt = Date.now();
      return v;
    });
  return pending;
}

const publishableKey = () => (process.env.SUPABASE_PUBLISHABLE_KEY ?? "").trim().replace(/^["'`]+|["'`]+$/g, "");

export const topicFor = (s: string, kind: LiveKind, owner: string, guest = "") =>
  "kg:" + createHash("sha256").update(`${s}|${kind}|${owner}|${guest}`, "utf8").digest("hex").slice(0, 32);

/** Config for the browser: project URL, publishable key and the channel names for these kinds. null = poll only. */
export async function liveConfig(owner: string, kinds: LiveKind[], guestId = ""): Promise<LiveConfig> {
  const key = publishableKey();
  if (!hasSupabase() || key.length < 20) return null;
  const s = await getSalt();
  if (!s) return null;
  const topics: Partial<Record<LiveKind, string>> = {};
  for (const k of kinds) {
    if (k === "guest" && !guestId) continue;
    topics[k] = topicFor(s, k, owner, k === "guest" ? guestId : "");
  }
  return { url: supabaseUrl(), key, topics };
}

async function send(owner: string, kinds: LiveKind[], guestId: string) {
  const s = await getSalt();
  if (!s) return;
  const messages = kinds.map((k) => ({ topic: topicFor(s, k, owner, k === "guest" ? guestId : ""), event: "ping", payload: {}, private: false }));
  await fetch(`${supabaseUrl()}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ messages }),
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  })
    .then((r) => r.body?.cancel())
    .catch(() => {});
}

/** Tell open pages that this kind of data changed (guest = the guest whose chat changed). Runs after the response
    is sent and never throws: a missed signal only means pages pick the change up at their next poll. */
export function signal(owner: string, kinds: LiveKind[], guestId = "") {
  if (!hasSupabase() || !kinds.length) return;
  const job = () => send(owner, kinds, guestId).catch(() => {});
  try {
    after(job);
  } catch {
    void job(); // outside a request (shouldn't happen): send right away
  }
}
