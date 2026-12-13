/* Push notifications for the invite's owner (Web Push), so their phone or computer shows "X sent a wish" even when
   no admin tab is open. Server only.
   - The owner turns them on from the bell in the admin menu: the browser makes a PushSubscription for this site's
     public VAPID key, saved in push_subs (supabase/schema.sql) under their owner id.
   - notifyOwner() runs after a guest's RSVP, wish, chat message or check-in photo and sends to every saved device
     of that owner, in the language the device was set up in. Devices the push service says are gone are deleted.
   - VAPID keys: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY on Vercel if set, otherwise a pair the server makes once and
     keeps in push_keys (readable only with the secret key).
   - iPhone / iPad: Safari only delivers Web Push to a site added to the Home Screen (iOS 16.4+); the admin pages
     have a manifest for that (public/admin.webmanifest). */
import "server-only";
import { after } from "next/server";
import * as webpush from "web-push";
import { adminText } from "./admin-dict";
import { ownerActive } from "./accounts";
import { isLang, type Lang } from "./i18n";
import { siteUrl } from "./site";
import { hasSupabase, rest } from "./store";

export type PushKind = "rsvp" | "book" | "checkins" | "chat" | "request";
type Sub = { endpoint: string; owner: string; p256dh: string; auth: string; lang: string };
type Keys = { publicKey: string; privateKey: string };

let keys: Keys | null = null;
let pending: Promise<Keys | null> | null = null;

/** The site's VAPID keys (env first, else made once and stored in Supabase). null = push isn't available. */
async function vapid(): Promise<Keys | null> {
  const envPub = (process.env.VAPID_PUBLIC_KEY ?? "").trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY ?? "").trim();
  if (envPub && envPriv) return { publicKey: envPub, privateKey: envPriv };
  if (keys) return keys;
  if (!hasSupabase()) return null;
  pending ??= (async () => {
    const read = async () => (await rest<{ public_key: string; private_key: string }[]>("GET", "push_keys?select=public_key,private_key&id=eq.1"))?.[0];
    let row = await read();
    if (!row) {
      const made = webpush.generateVAPIDKeys();
      // Two servers starting at once: the first insert wins and both read it back
      await rest("POST", "push_keys?on_conflict=id", { id: 1, public_key: made.publicKey, private_key: made.privateKey }, "resolution=ignore-duplicates").catch(() => {});
      row = await read();
    }
    return row ? { publicKey: row.public_key, privateKey: row.private_key } : null;
  })()
    .catch(() => null)
    .then((k) => {
      pending = null;
      if (k) keys = k;
      return k;
    });
  return pending;
}

/** Public key for the browser (applicationServerKey); null when push isn't set up */
export async function pushPublicKey(): Promise<string | null> {
  return (await vapid())?.publicKey ?? null;
}

const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;

/** Save (or move to this owner) a device's subscription. Only https endpoints with sane keys are accepted. */
export async function savePushSub(owner: string, sub: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }, lang: Lang) {
  const endpoint = String(sub?.endpoint ?? "");
  const p256dh = String(sub?.keys?.p256dh ?? "");
  const auth = String(sub?.keys?.auth ?? "");
  let ok = false;
  try {
    ok = new URL(endpoint).protocol === "https:" && endpoint.length < 1000;
  } catch {}
  if (!ok || !B64URL.test(p256dh) || p256dh.length > 200 || !B64URL.test(auth) || auth.length > 100) throw new Error("BAD_SUB");
  await rest("POST", "push_subs?on_conflict=endpoint", { endpoint, owner, p256dh, auth, lang }, "resolution=merge-duplicates");
}

export async function deletePushSub(owner: string, endpoint: string) {
  await rest("DELETE", `push_subs?owner=eq.${encodeURIComponent(owner)}&endpoint=eq.${encodeURIComponent(String(endpoint ?? ""))}`);
}

const PAGE: Record<PushKind, string> = { rsvp: "/admin/stats", book: "/admin/guestbook", checkins: "/admin/checkins", chat: "/admin/chat", request: "/admin/users#requests" };
const short = (s: string, n = 140) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

async function send(owner: string, kind: PushKind, who: string, text: string, extra: { yes?: boolean; guestId?: string }) {
  const k = await vapid();
  if (!k || !(await ownerActive(owner))) return;
  const subs = await rest<Sub[]>("GET", `push_subs?select=endpoint,owner,p256dh,auth,lang&owner=eq.${encodeURIComponent(owner)}`);
  if (!subs?.length) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT?.trim() || siteUrl.origin, k.publicKey, k.privateKey);
  await Promise.all(
    subs.map(async (s) => {
      const t = adminText[isLang(s.lang) ? s.lang : "vi"].nav;
      const title = kind === "rsvp" ? t.nRsvp(who, !!extra.yes) : kind === "book" ? t.nBook(who) : kind === "checkins" ? t.nCheckins(who) : kind === "request" ? t.nRequest(who) : t.nChat(who);
      const url = kind === "chat" && extra.guestId ? `${PAGE.chat}?g=${encodeURIComponent(extra.guestId)}` : PAGE[kind];
      // Same tag per kind (and per guest for chat): a burst of messages replaces one notification instead of piling up
      const tag = `kg-${kind}${kind === "chat" && extra.guestId ? `-${extra.guestId}` : ""}`;
      const payload = JSON.stringify({ title, body: short(text), url, tag });
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 24 * 3600, urgency: "high", timeout: 8000 });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await deletePushSub(owner, s.endpoint).catch(() => {});
      }
    }),
  );
}

/** Tell the owner's devices about something a guest did. Runs after the response; never throws. */
export function notifyOwner(owner: string, kind: PushKind, who: string, text = "", extra: { yes?: boolean; guestId?: string } = {}) {
  if (!hasSupabase()) return;
  const job = () => send(owner, kind, who, text, extra).catch(() => {});
  try {
    after(job);
  } catch {
    void job();
  }
}

/** A test notification to the owner's devices (from the admin menu) */
export async function testPush(owner: string, lang: Lang) {
  const t = adminText[lang].nav;
  await send(owner, "book", t.pushTestWho, t.pushTestBody, {});
}
