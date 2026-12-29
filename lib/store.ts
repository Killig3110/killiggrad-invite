/* Guest data storage: Supabase (free tier) through its REST API, no extra library.
   In local dev without Supabase, falls back to .data/*.json (gitignored).
   Every row carries an "owner": the account whose invite it belongs to (lib/owner.ts). Admin functions take the
   logged-in owner and only ever read or change that owner's rows.
   Server only. The secret key never reaches the browser. */
import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { clean, cleanId, type Guest } from "./guest";
import { isLang } from "./i18n";
import { MAIN_OWNER } from "./owner";

export type StoredGuest = { id: string; owner: string; prefix: string; name: string; template: string; lang: string; created_at: string; /** link version: raised when the link is revoked, so older links stop working */ link_v?: number; /** marked as sent by the owner (null = not yet) */ sent_at?: string | null; /** "*" = an open link many people answer through; an open link's id = a person who joined through it; "" = an ordinary guest */ via?: string };

/** guests.via of an open link (see joinOpenLink) */
export const OPEN_LINK = "*";
export const isOpenLink = (g: Pick<StoredGuest, "via"> | null | undefined) => g?.via === OPEN_LINK;

/** Rows saved locally before accounts existed have no owner: they belong to the main admin */
const ownerOf = (r: { owner?: string }) => r.owner || MAIN_OWNER;
/** Owner id safe to put in a PostgREST filter (lower case letters, digits, "-") */
const ownerQ = (owner: string) => {
  const o = String(owner ?? "").replace(/[^a-z0-9-]/g, "");
  if (!o) throw new Error("NO_OWNER");
  return o;
};

/** Strip what people often paste along with the value: spaces, quotes, a trailing slash or /rest/v1, upper case. */
const tidy = (v: string | undefined) => (v ?? "").trim().replace(/^["'`]+|["'`]+$/g, "").trim();
export const supabaseUrl = () => url();
const url = () => {
  const v = tidy(process.env.SUPABASE_URL);
  // Also accept the dashboard address or the bare project id
  const ref = /supabase\.com\/dashboard\/project\/([a-z0-9]+)/i.exec(v)?.[1] ?? (/^[a-z0-9]{15,30}$/i.test(v) ? v : "");
  if (ref) return `https://${ref.toLowerCase()}.supabase.co`;
  return v
    .replace(/\/(rest|auth|storage)\/v1\/?.*$/i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
};
const secretKey = () => tidy(process.env.SUPABASE_SECRET_KEY);
export const hasSupabase = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url()) && secretKey().length > 20;
const isProd = () => process.env.NODE_ENV === "production";
/** Whether we can store data: Supabase is configured, or we are in local dev */
export const canStore = () => hasSupabase() || !isProd();

/** null = ready; otherwise a problem code the admin page turns into a hint (lib/admin-dict.ts) */
export function storeSetupProblem(): "noSupabase" | "badSupabaseUrl" | "badSupabaseKey" | null {
  if (hasSupabase()) return null;
  if (!url() && !secretKey()) return "noSupabase";
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url())) return "badSupabaseUrl";
  return "badSupabaseKey";
}

/* ---------- Supabase REST ---------- */

export function headers(extra: Record<string, string> = {}) {
  const k = secretKey();
  // New-style keys (sb_secret_...) go in apikey only; legacy service_role JWT keys also go in Authorization.
  const h: Record<string, string> = { apikey: k, "Content-Type": "application/json", ...extra };
  if (!k.startsWith("sb_")) h.Authorization = `Bearer ${k}`;
  return h;
}

export async function rest<T>(method: string, pathAndQuery: string, body?: unknown, prefer?: string): Promise<T> {
  const r = await fetch(`${url()}/rest/v1/${pathAndQuery}`, {
    signal: AbortSignal.timeout(10000),
    method,
    headers: headers(prefer ? { Prefer: prefer } : {}),
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) {
    // Keep PostgREST's error code (e.g. PGRST205 = table missing) so the admin can show the real cause
    const err = (await r.json().catch(() => null)) as { code?: string; message?: string } | null;
    throw new Error(`SUPABASE_${r.status}_${err?.code ?? ""}_${(err?.message ?? "").slice(0, 120)}`);
  }
  const text = await r.text();
  return (text ? JSON.parse(text) : null) as T;
}

/* ---------- Local dev files ---------- */

const LOCAL_DIR = path.join(process.cwd(), ".data");
export async function readLocal<T>(name: string): Promise<T[]> {
  try {
    const v = JSON.parse(await readFile(path.join(LOCAL_DIR, name), "utf8"));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export async function writeLocal(name: string, rows: unknown[]) {
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, name), JSON.stringify(rows, null, 2));
}

function assertStore() {
  if (!canStore()) throw new Error("NO_STORE");
}

/* ---------- Guests ---------- */

const ID_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
function newId(len = 8) {
  const bytes = randomBytes(len);
  let s = "";
  for (const b of bytes) s += ID_CHARS[b % ID_CHARS.length];
  return s;
}

const GUESTS = "guests.json";
const MAX_GUESTS = 2000;

const GUEST_COLS = "id,owner,prefix,name,template,lang,created_at";
/* guests.link_v, guests.sent_at and guests.via came later (supabase/schema.sql). Until the schema is run again, read
   without the newer ones (every link = v1; sent marks stay in the browser; no open links). */
const LATER = ["link_v", "sent_at", "via"] as const;
let laterCols: number = LATER.length; // how many of LATER the table has, as far as we know
let laterKnown = false;
const missingColumn = (e: unknown) => /^SUPABASE_\d+_(42703|PGRST204)_/.test(e instanceof Error ? e.message : "");
async function selectGuests(query: string): Promise<StoredGuest[]> {
  for (;;) {
    const cols = [GUEST_COLS, ...LATER.slice(0, laterCols)].join(",");
    try {
      const rows = await rest<StoredGuest[]>("GET", `guests?select=${cols}&${query}`);
      laterKnown = true;
      return rows;
    } catch (e) {
      if (!missingColumn(e) || laterCols === 0) throw e;
      laterCols--;
    }
  }
}
const has = (col: (typeof LATER)[number]) => !laterKnown || laterCols > LATER.indexOf(col);
const sentColOk = () => has("sent_at");
/** Whether open links can be stored (false until supabase/schema.sql adds guests.via) */
export const openLinksStored = () => !hasSupabase() || has("via");

/** Whether sent marks can be stored with the guests (false until supabase/schema.sql adds guests.sent_at) */
export function sentMarksStored() {
  return !hasSupabase() || sentColOk();
}

/** Mark (or unmark) some of the owner's guests as sent; guests of other owners are left alone */
export async function setGuestsSent(owner: string, ids: string[], sent: boolean) {
  assertStore();
  const o = ownerQ(owner);
  const list = [...new Set(ids.map(cleanId).filter(Boolean))].slice(0, MAX_GUESTS);
  if (!list.length) return;
  const at = sent ? new Date().toISOString() : null;
  if (hasSupabase()) {
    if (!sentColOk()) throw new Error("NEEDS_SCHEMA");
    try {
      for (let i = 0; i < list.length; i += 200) await rest("PATCH", `guests?owner=eq.${o}&id=in.(${list.slice(i, i + 200).join(",")})`, { sent_at: at });
    } catch (e) {
      if (!missingColumn(e)) throw e;
      throw new Error("NEEDS_SCHEMA");
    }
    return;
  }
  const want = new Set(list);
  await writeLocal(GUESTS, (await readLocal<StoredGuest>(GUESTS)).map((x) => (want.has(x.id) && ownerOf(x) === o ? { ...x, sent_at: at } : x)));
}

/** The owner's guests, newest first. Open links are not people, so they are left out unless asked for. */
export async function listGuests(owner: string, opts: { withOpen?: boolean } = {}): Promise<StoredGuest[]> {
  const o = ownerQ(owner);
  let rows: StoredGuest[];
  if (hasSupabase()) rows = await selectGuests(`owner=eq.${o}&order=created_at.desc&limit=${MAX_GUESTS}`);
  else if (isProd()) return [];
  else
    rows = (await readLocal<StoredGuest>(GUESTS))
      .map((g) => ({ ...g, owner: ownerOf(g) }))
      .filter((g) => g.owner === o)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return opts.withOpen ? rows : rows.filter((g) => !isOpenLink(g));
}

export async function getGuest(id: string): Promise<StoredGuest | null> {
  const gid = cleanId(id);
  if (!gid) return null;
  if (hasSupabase()) {
    const rows = await selectGuests(`id=eq.${gid}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  const g = (await readLocal<StoredGuest>(GUESTS)).find((x) => x.id === gid);
  return g ? { ...g, owner: ownerOf(g) } : null;
}

/** Only these guests of an owner (id, prefix, name), for showing names without loading the whole guest list */
export async function guestsByIds(owner: string, ids: string[]): Promise<Pick<StoredGuest, "id" | "prefix" | "name">[]> {
  const o = ownerQ(owner);
  const list = [...new Set(ids.map(cleanId).filter(Boolean))].slice(0, 300);
  if (!list.length) return [];
  if (hasSupabase()) return rest("GET", `guests?select=id,prefix,name&owner=eq.${o}&id=in.(${list.join(",")})&limit=${list.length}`);
  if (isProd()) return [];
  const want = new Set(list);
  return (await listGuests(o)).filter((g) => want.has(g.id));
}

/** Store one or more new guests and return them with their ids */
export async function addGuests(owner: string, list: Guest[], via = ""): Promise<StoredGuest[]> {
  assertStore();
  if (via && hasSupabase() && !openLinksStored()) throw new Error("NEEDS_SCHEMA");
  const o = ownerQ(owner);
  const now = Date.now();
  const rows: StoredGuest[] = list
    .map((g, i) => ({
      id: newId(),
      owner: o,
      prefix: clean(g.prefix),
      name: clean(g.name),
      template: clean(g.template).replace(/[^a-z0-9-]/g, ""),
      lang: isLang(g.lang) && g.lang !== "vi" ? g.lang : "",
      created_at: new Date(now + i).toISOString(), // keeps input order for bulk creation
      ...(via ? { via } : {}),
    }))
    .filter((g) => g.name)
    .slice(0, 200);
  if (!rows.length) return [];
  if (hasSupabase()) {
    try {
      return await rest<StoredGuest[]>("POST", "guests", rows, "return=representation");
    } catch (e) {
      if (via && missingColumn(e)) throw new Error("NEEDS_SCHEMA");
      throw e;
    }
  }
  const all = await readLocal<StoredGuest>(GUESTS);
  await writeLocal(GUESTS, [...rows, ...all].slice(0, MAX_GUESTS));
  return rows;
}

/** How many people joined through each of the owner's open links (open link id -> count) */
export async function joinedCounts(owner: string): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  for (const g of await listGuests(owner)) if (g.via) m.set(g.via, (m.get(g.via) ?? 0) + 1);
  return m;
}

export const MAX_JOINS_PER_LINK = 500;

/** A person answering through an open link: becomes a guest of their own (via = the open link's id), with the open
    link's template and language, and their RSVP. Returns the new guest. */
export async function joinOpenLink(link: StoredGuest, name: string, attending: boolean, companions: number): Promise<StoredGuest> {
  if (!isOpenLink(link)) throw new Error("NOT_OPEN");
  const who = clean(name);
  if (!who) throw new Error("EMPTY");
  if (((await joinedCounts(link.owner)).get(link.id) ?? 0) >= MAX_JOINS_PER_LINK) throw new Error("TOO_MANY");
  const [g] = await addGuests(link.owner, [{ prefix: "", name: who, template: link.template || undefined, lang: isLang(link.lang) ? link.lang : undefined }], link.id);
  if (!g) throw new Error("EMPTY");
  await saveRsvp(g, attending, companions);
  return g;
}

/** Delete one of the owner's guests (a guest of another owner is left alone) */
export async function deleteGuest(owner: string, id: string) {
  assertStore();
  const gid = cleanId(id);
  if (!gid) return;
  const g = await getGuest(gid);
  if (!g || g.owner !== ownerQ(owner)) return;
  await removeGuests([gid], owner);
}

/** Delete many of the owner's guests at once; ids that aren't theirs are skipped. Returns how many were deleted. */
export async function deleteGuests(owner: string, ids: string[]): Promise<number> {
  assertStore();
  const want = new Set(ids.map(cleanId).filter(Boolean));
  if (!want.size) return 0;
  const mine = (await listGuests(owner, { withOpen: true })).filter((g) => want.has(g.id)).map((g) => g.id);
  for (let i = 0; i < mine.length; i += 200) await removeGuests(mine.slice(i, i + 200), owner);
  return mine.length;
}

/** Revoke a guest's link: raise its version so links already sent stop working; returns the guest with the new
    version (the admin then gets a fresh link). Their RSVP, wishes and photos stay. */
export async function bumpGuestLink(owner: string, id: string): Promise<StoredGuest | null> {
  assertStore();
  const gid = cleanId(id);
  const g = gid ? await getGuest(gid) : null;
  if (!g || g.owner !== ownerQ(owner)) return null;
  const v = Math.min(9999, (g.link_v ?? 1) + 1);
  if (hasSupabase()) {
    if (!has("link_v")) throw new Error("NEEDS_SCHEMA");
    await rest("PATCH", `guests?id=eq.${gid}&owner=eq.${ownerQ(owner)}`, { link_v: v });
  } else {
    await writeLocal(GUESTS, (await readLocal<StoredGuest>(GUESTS)).map((x) => (x.id === gid ? { ...x, link_v: v } : x)));
  }
  return { ...g, link_v: v };
}

/** Change the template of one of the owner's guests ("" = the invite's default). Links already sent keep working
    and open the new template (lib/guest-access.ts liveGuest reads it from here). Returns the updated guest. */
export async function setGuestTemplate(owner: string, id: string, template: string): Promise<StoredGuest | null> {
  assertStore();
  const gid = cleanId(id);
  const g = gid ? await getGuest(gid) : null;
  if (!g || g.owner !== ownerQ(owner)) return null;
  const tpl = clean(template).replace(/[^a-z0-9-]/g, "");
  if (hasSupabase()) await rest("PATCH", `guests?id=eq.${gid}&owner=eq.${ownerQ(owner)}`, { template: tpl });
  else await writeLocal(GUESTS, (await readLocal<StoredGuest>(GUESTS)).map((x) => (x.id === gid ? { ...x, template: tpl } : x)));
  return { ...g, template: tpl };
}

/** Change the template of many of the owner's guests at once ({id, template} pairs, "" = the invite's default).
    One update per distinct template; guests of other owners are left alone. Returns the updated guests. */
export async function setGuestTemplates(owner: string, items: { id: string; template: string }[]): Promise<StoredGuest[]> {
  assertStore();
  const o = ownerQ(owner);
  const want = new Map<string, string>();
  for (const it of items.slice(0, MAX_GUESTS)) {
    const gid = cleanId(it.id);
    if (gid) want.set(gid, clean(it.template).replace(/[^a-z0-9-]/g, ""));
  }
  if (!want.size) return [];
  const mine = (await listGuests(o)).filter((g) => want.has(g.id));
  if (hasSupabase()) {
    const byTpl = new Map<string, string[]>();
    for (const g of mine) byTpl.set(want.get(g.id)!, [...(byTpl.get(want.get(g.id)!) ?? []), g.id]);
    for (const [tpl, ids] of byTpl)
      for (let i = 0; i < ids.length; i += 200) await rest("PATCH", `guests?owner=eq.${o}&id=in.(${ids.slice(i, i + 200).join(",")})`, { template: tpl });
  } else {
    await writeLocal(GUESTS, (await readLocal<StoredGuest>(GUESTS)).map((x) => (want.has(x.id) && mine.some((g) => g.id === x.id) ? { ...x, template: want.get(x.id)! } : x)));
  }
  return mine.map((g) => ({ ...g, template: want.get(g.id)! }));
}

/** Delete everything an owner stored: guests and, through them, replies, messages, opens and check-in photos */
export async function deleteOwnerData(owner: string) {
  assertStore();
  const o = ownerQ(owner);
  if (hasSupabase()) {
    const photos = await listCheckins(o).catch(() => []);
    for (let i = 0; i < photos.length; i += 100) {
      await storage("DELETE", `object/${BUCKET}`, JSON.stringify({ prefixes: photos.slice(i, i + 100).map((c) => c.path) })).catch(() => {});
    }
    await rest("DELETE", `guests?owner=eq.${o}`);
    await deletePresence(o).catch(() => {});
    await rest("DELETE", `push_subs?owner=eq.${o}`).catch(() => {}); // phones that got this owner's notifications
    return;
  }
  const ids = (await readLocal<StoredGuest>(GUESTS)).filter((g) => ownerOf(g) === o).map((g) => g.id);
  if (ids.length) await removeGuests(ids, o);
  await deletePresence(o);
}

async function removeGuests(ids: string[], owner: string) {
  const o = ownerQ(owner);
  if (hasSupabase()) {
    // Check-in files aren't covered by "on delete cascade": remove them from the bucket first
    const photos = (await listCheckins(o).catch(() => [])).filter((c) => ids.includes(c.guest_id));
    if (photos.length) await storage("DELETE", `object/${BUCKET}`, JSON.stringify({ prefixes: photos.map((c) => c.path) })).catch(() => {});
    await rest("DELETE", `guests?owner=eq.${o}&id=in.(${ids.join(",")})`);
    await deletePresence(o, ids).catch(() => {});
    return;
  }
  await deletePresence(o, ids);
  const gone = new Set(ids);
  await writeLocal(GUESTS, (await readLocal<StoredGuest>(GUESTS)).filter((g) => !gone.has(g.id)));
  // Same as "on delete cascade" in Supabase
  for (const file of ["rsvps.json", "messages.json", "opens.json", "checkins.json", "chats.json"]) {
    const rows = await readLocal<{ guest_id: string }>(file);
    if (rows.length) await writeLocal(file, rows.filter((r) => !gone.has(r.guest_id)));
  }
  for (const gid of ids) await rm(path.join(LOCAL_DIR, "checkins", gid), { recursive: true, force: true });
}

/* ---------- RSVP ---------- */

export type Rsvp = { guest_id: string; owner: string; attending: boolean; companions: number; updated_at: string };
const RSVP_COLS = "guest_id,owner,attending,companions,updated_at";
const RSVPS = "rsvps.json";
export const MAX_COMPANIONS = 10;

export async function getRsvp(guestId: string): Promise<Rsvp | null> {
  const gid = cleanId(guestId);
  if (!gid) return null;
  if (hasSupabase()) {
    const rows = await rest<Rsvp[]>("GET", `rsvps?select=${RSVP_COLS}&guest_id=eq.${gid}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  return (await readLocal<Rsvp>(RSVPS)).find((r) => r.guest_id === gid) ?? null;
}

export async function listRsvps(owner: string): Promise<Rsvp[]> {
  const o = ownerQ(owner);
  if (hasSupabase()) return rest<Rsvp[]>("GET", `rsvps?select=${RSVP_COLS}&owner=eq.${o}&order=updated_at.desc&limit=${MAX_GUESTS}`);
  if (isProd()) return [];
  return (await readLocal<Rsvp>(RSVPS)).filter((r) => ownerOf(r) === o);
}

/** Save (or replace) a guest's answer */
export async function saveRsvp(guest: Pick<StoredGuest, "id" | "owner">, attending: boolean, companions: number): Promise<Rsvp> {
  assertStore();
  const row: Rsvp = {
    guest_id: cleanId(guest.id),
    owner: ownerQ(guest.owner),
    attending: !!attending,
    companions: attending ? Math.max(0, Math.min(MAX_COMPANIONS, Math.floor(Number(companions) || 0))) : 0,
    updated_at: new Date().toISOString(),
  };
  if (!row.guest_id) throw new Error("NO_GUEST");
  if (hasSupabase()) {
    const rows = await rest<Rsvp[]>("POST", "rsvps?on_conflict=guest_id", row, "resolution=merge-duplicates,return=representation");
    return rows[0] ?? row;
  }
  const all = (await readLocal<Rsvp>(RSVPS)).filter((r) => r.guest_id !== row.guest_id);
  await writeLocal(RSVPS, [row, ...all]);
  return row;
}

/* ---------- Guestbook ---------- */

export type Message = { id: number; guest_id: string; owner: string; prefix: string; name: string; body: string; approved: boolean; created_at: string };
const MESSAGES = "messages.json";
export const MAX_MESSAGE = 500;
export const MAX_MESSAGES_PER_GUEST = 5;
const MSG_COLS = "id,guest_id,owner,prefix,name,body,approved,created_at";

/** Message text: NFC, no control characters except line breaks, at most 3 blank lines in a row, trimmed */
export function cleanMessage(s: unknown) {
  return String(s ?? "")
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩]/g, "")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim()
    .slice(0, MAX_MESSAGE);
}

/** An owner's guestbook wishes: the shown ones (on the invite), or all of them (admin). Wishes are shown as soon as
    they are sent ("approved" defaults to true); the owner can hide one at /admin/guestbook. */
export async function listMessages(owner: string, opts: { approvedOnly?: boolean; guestId?: string } = {}): Promise<Message[]> {
  const o = ownerQ(owner);
  const gid = opts.guestId ? cleanId(opts.guestId) : "";
  if (hasSupabase()) {
    const q = [`select=${MSG_COLS}`, `owner=eq.${o}`, "order=created_at.desc", "limit=500"];
    if (opts.approvedOnly) q.push("approved=is.true");
    if (gid) q.push(`guest_id=eq.${gid}`);
    return rest<Message[]>("GET", `messages?${q.join("&")}`);
  }
  if (isProd()) return [];
  return (await readLocal<Message>(MESSAGES))
    .map((m) => ({ ...m, owner: ownerOf(m) }))
    .filter((m) => m.owner === o && (!opts.approvedOnly || m.approved) && (!gid || m.guest_id === gid))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function addMessage(guest: Pick<StoredGuest, "id" | "owner" | "prefix" | "name">, body: string): Promise<Message> {
  assertStore();
  const text = cleanMessage(body);
  if (!text) throw new Error("EMPTY");
  if ((await listMessages(guest.owner, { guestId: guest.id })).length >= MAX_MESSAGES_PER_GUEST) throw new Error("TOO_MANY");
  const row = { guest_id: cleanId(guest.id), owner: ownerQ(guest.owner), prefix: clean(guest.prefix), name: clean(guest.name), body: text, approved: true }; // shown right away; the owner can still hide it
  if (hasSupabase()) {
    const rows = await rest<Message[]>("POST", `messages?select=${MSG_COLS}`, row, "return=representation");
    return rows[0];
  }
  const all = await readLocal<Message>(MESSAGES);
  const msg: Message = { ...row, id: all.reduce((n, m) => Math.max(n, m.id), 0) + 1, created_at: new Date().toISOString() };
  await writeLocal(MESSAGES, [msg, ...all]);
  return msg;
}

export async function setMessageApproved(owner: string, id: number, approved: boolean) {
  assertStore();
  const o = ownerQ(owner);
  const mid = Math.floor(Number(id));
  if (!(mid > 0)) return;
  if (hasSupabase()) {
    await rest("PATCH", `messages?id=eq.${mid}&owner=eq.${o}`, { approved: !!approved });
    return;
  }
  await writeLocal(MESSAGES, (await readLocal<Message>(MESSAGES)).map((m) => (m.id === mid && ownerOf(m) === o ? { ...m, approved: !!approved } : m)));
}

export async function deleteMessage(owner: string, id: number) {
  assertStore();
  const o = ownerQ(owner);
  const mid = Math.floor(Number(id));
  if (!(mid > 0)) return;
  if (hasSupabase()) {
    await rest("DELETE", `messages?id=eq.${mid}&owner=eq.${o}`);
    return;
  }
  await writeLocal(MESSAGES, (await readLocal<Message>(MESSAGES)).filter((m) => !(m.id === mid && ownerOf(m) === o)));
}

/* ---------- Opens ---------- */

export type Open = { guest_id: string; owner: string; first_at: string; last_at: string; count: number };
const OPENS = "opens.json";

/** Note that a guest opened their link (first time, latest time, count) */
export async function recordOpen(guest: Pick<StoredGuest, "id" | "owner">) {
  assertStore();
  const gid = cleanId(guest.id);
  if (!gid) return;
  if (hasSupabase()) {
    await rest("POST", "rpc/record_open", { gid }); // the function copies the owner from the guest row
    return;
  }
  const all = await readLocal<Open>(OPENS);
  const now = new Date().toISOString();
  const old = all.find((o) => o.guest_id === gid);
  const owner = ownerQ(guest.owner);
  const row: Open = old ? { ...old, owner, last_at: now, count: old.count + 1 } : { guest_id: gid, owner, first_at: now, last_at: now, count: 1 };
  await writeLocal(OPENS, [row, ...all.filter((o) => o.guest_id !== gid)]);
}

export async function listOpens(owner: string): Promise<Open[]> {
  const o = ownerQ(owner);
  if (hasSupabase()) return rest<Open[]>("GET", `opens?select=guest_id,owner,first_at,last_at,count&owner=eq.${o}&order=first_at.desc&limit=${MAX_GUESTS}`);
  if (isProd()) return [];
  return (await readLocal<Open>(OPENS)).filter((x) => ownerOf(x) === o);
}

/* ---------- Check-in photos ---------- */

export type Checkin = {
  id: number;
  guest_id: string;
  owner: string;
  path: string;
  created_at: string;
  /** Short caption the guest wrote */
  caption: string;
  /** The guest wants it on the shared photo wall */
  shared: boolean;
  /** The owner approved it for the photo wall */
  approved: boolean;
};
const CHECKIN_COLS = "id,guest_id,owner,path,created_at,caption,shared,approved";
export const MAX_CAPTION = 140;
const withCheckinDefaults = (c: Partial<Checkin>) => ({ caption: "", shared: false, approved: false, ...c }) as Checkin;
const CHECKINS = "checkins.json";
const BUCKET = "checkins";
export const MAX_CHECKIN_BYTES = 4 * 1024 * 1024;
export const MAX_CHECKINS_PER_GUEST = 10;
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function storage(method: string, pathAndQuery: string, body?: BodyInit, type = "application/json") {
  const h = headers({ "Content-Type": type });
  const r = await fetch(`${url()}/storage/v1/${pathAndQuery}`, { method, headers: h, body, cache: "no-store" });
  if (!r.ok) throw new Error(`STORAGE_${r.status}`);
  return r;
}

export async function listCheckins(owner: string, guestId?: string): Promise<Checkin[]> {
  const o = ownerQ(owner);
  const gid = guestId ? cleanId(guestId) : "";
  if (hasSupabase()) {
    const q = [`select=${CHECKIN_COLS}`, `owner=eq.${o}`, "order=created_at.desc", "limit=1000"];
    if (gid) q.push(`guest_id=eq.${gid}`);
    return rest<Checkin[]>("GET", `checkins?${q.join("&")}`);
  }
  if (isProd()) return [];
  return (await readLocal<Checkin>(CHECKINS))
    .map((c) => withCheckinDefaults({ ...c, owner: ownerOf(c) }))
    .filter((c) => c.owner === o && (!gid || c.guest_id === gid))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Save a check-in photo for a guest (bytes already checked for size; type must be JPEG, PNG or WebP) */
export async function addCheckin(
  guest: Pick<StoredGuest, "id" | "owner">,
  bytes: Uint8Array,
  type: string,
  opts: { caption?: string; shared?: boolean } = {},
): Promise<Checkin> {
  assertStore();
  const caption = cleanMessage(opts.caption).replace(/\n+/g, " ").slice(0, MAX_CAPTION);
  const shared = opts.shared === true;
  const gid = cleanId(guest.id);
  const owner = ownerQ(guest.owner);
  const ext = PHOTO_TYPES[type];
  if (!gid || !ext) throw new Error("BAD_PHOTO");
  if (bytes.byteLength > MAX_CHECKIN_BYTES) throw new Error("TOO_BIG");
  if ((await listCheckins(owner, gid)).length >= MAX_CHECKINS_PER_GUEST) throw new Error("TOO_MANY");
  const file = `${gid}/${Date.now()}-${newId(6)}.${ext}`;
  if (hasSupabase()) {
    await storage("POST", `object/${BUCKET}/${file}`, new Blob([bytes as BlobPart], { type }), type);
    try {
      const rows = await rest<Checkin[]>("POST", `checkins?select=${CHECKIN_COLS}`, { guest_id: gid, owner, path: file, caption, shared }, "return=representation");
      return rows[0];
    } catch (e) {
      await storage("DELETE", `object/${BUCKET}`, JSON.stringify({ prefixes: [file] })).catch(() => {});
      throw e;
    }
  }
  const dir = path.join(LOCAL_DIR, "checkins", gid);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, "checkins", file), bytes);
  const all = await readLocal<Checkin>(CHECKINS);
  const row: Checkin = {
    id: all.reduce((n, c) => Math.max(n, c.id), 0) + 1,
    guest_id: gid,
    owner,
    path: file,
    created_at: new Date().toISOString(),
    caption,
    shared,
    approved: false,
  };
  await writeLocal(CHECKINS, [row, ...all]);
  return row;
}

/** One of the owner's check-in photos; another owner's photo reads as missing */
async function findCheckin(owner: string, id: number): Promise<Checkin | null> {
  const o = ownerQ(owner);
  const cid = Math.floor(Number(id));
  if (!(cid > 0)) return null;
  if (hasSupabase()) {
    const rows = await rest<Checkin[]>("GET", `checkins?select=${CHECKIN_COLS}&id=eq.${cid}&owner=eq.${o}&limit=1`);
    return rows[0] ?? null;
  }
  if (isProd()) return null;
  const c = (await readLocal<Checkin>(CHECKINS)).find((x) => x.id === cid && ownerOf(x) === o);
  return c ? withCheckinDefaults(c) : null;
}

/** Who may see a check-in photo: the admin (any of their photos), or a guest (photos on the shared wall, and
    the guest's own photos). raw = the bytes themselves instead of a short-lived link (the recap video draws them on
    a canvas, which needs a same-origin image). */
export type CheckinAccess = { wallOnly?: boolean; guestId?: string; raw?: boolean };

/** A short-lived link to the photo (Supabase), or the file itself (local dev, or raw) */
export async function checkinPhoto(owner: string, id: number, access: CheckinAccess | boolean = {}): Promise<{ url: string } | { bytes: Buffer; type: string } | null> {
  const a: CheckinAccess = typeof access === "boolean" ? { wallOnly: access } : access;
  const c = await findCheckin(owner, id);
  if (!c) return null;
  const mine = !!a.guestId && c.guest_id === a.guestId;
  if (a.wallOnly && !(c.shared && c.approved) && !mine) return null;
  return bucketFile(c.path, 60, a.raw);
}

/** A file of the private bucket: a link that expires after `seconds` (Supabase) or the bytes */
async function bucketFile(file: string, seconds: number, raw = false): Promise<{ url: string } | { bytes: Buffer; type: string } | null> {
  const ext = file.split(".").pop() ?? "";
  const type = Object.keys(PHOTO_TYPES).find((k) => PHOTO_TYPES[k] === ext) ?? "application/octet-stream";
  if (hasSupabase()) {
    if (raw) {
      const r = await storage("GET", `object/authenticated/${BUCKET}/${file}`);
      return { bytes: Buffer.from(await r.arrayBuffer()), type };
    }
    const r = await storage("POST", `object/sign/${BUCKET}/${file}`, JSON.stringify({ expiresIn: seconds }));
    const { signedURL } = (await r.json()) as { signedURL?: string };
    return signedURL ? { url: `${url()}/storage/v1${signedURL}` } : null;
  }
  if (isProd() || file.includes("..")) return null;
  return { bytes: await readFile(path.join(LOCAL_DIR, "checkins", file)), type };
}

/* ---------- Recap photos (after the ceremony) ----------
   The owner's own ceremony photos, in the same private bucket under _recap/<owner>/ (lib/recap.ts). The list of
   photos lives in the invite content; this only stores, serves and deletes the files. */

/** Store one recap photo (type and size already checked); returns its path */
export async function saveRecapFile(owner: string, bytes: Uint8Array, type: string): Promise<string> {
  assertStore();
  const ext = PHOTO_TYPES[type];
  if (!ext) throw new Error("BAD_PHOTO");
  if (bytes.byteLength > MAX_CHECKIN_BYTES) throw new Error("TOO_BIG");
  const file = `_recap/${ownerQ(owner)}/${Date.now()}-${newId(8)}.${ext}`;
  if (hasSupabase()) {
    await storage("POST", `object/${BUCKET}/${file}`, new Blob([bytes as BlobPart], { type }), type);
    return file;
  }
  await mkdir(path.dirname(path.join(LOCAL_DIR, "checkins", file)), { recursive: true });
  await writeFile(path.join(LOCAL_DIR, "checkins", file), bytes);
  return file;
}

/** A recap photo of this owner: a link valid for an hour (so the page can keep showing it), or the bytes */
export async function recapFile(owner: string, file: string, raw = false) {
  if (!file.startsWith(`_recap/${ownerQ(owner)}/`)) return null;
  return bucketFile(file, 3600, raw);
}

export async function deleteRecapFiles(files: string[]) {
  const list = files.filter((f) => f.startsWith("_recap/") && !f.includes(".."));
  if (!list.length) return;
  if (hasSupabase()) {
    for (let i = 0; i < list.length; i += 100) await storage("DELETE", `object/${BUCKET}`, JSON.stringify({ prefixes: list.slice(i, i + 100) }));
    return;
  }
  for (const f of list) await rm(path.join(LOCAL_DIR, "checkins", f), { force: true });
}

export async function deleteCheckin(owner: string, id: number) {
  assertStore();
  const c = await findCheckin(owner, id);
  if (!c) return;
  if (hasSupabase()) {
    await storage("DELETE", `object/${BUCKET}`, JSON.stringify({ prefixes: [c.path] }));
    await rest("DELETE", `checkins?id=eq.${c.id}`);
    return;
  }
  await rm(path.join(LOCAL_DIR, "checkins", c.path), { force: true });
  await writeLocal(CHECKINS, (await readLocal<Checkin>(CHECKINS)).filter((x) => x.id !== c.id));
}

/** Owner approves (or takes back) a shared photo for the photo wall. Only photos the guest chose to share can go up. */
export async function setCheckinApproved(owner: string, id: number, approved: boolean) {
  assertStore();
  const c = await findCheckin(owner, id);
  if (!c || (approved && !c.shared)) return;
  if (hasSupabase()) {
    await rest("PATCH", `checkins?id=eq.${c.id}&owner=eq.${ownerQ(owner)}`, { approved: !!approved });
    return;
  }
  await writeLocal(CHECKINS, (await readLocal<Checkin>(CHECKINS)).map((x) => (x.id === c.id ? { ...x, approved: !!approved } : x)));
}

/** The photo wall: shared photos the owner approved, newest first */
export async function listWall(owner: string): Promise<Checkin[]> {
  const o = ownerQ(owner);
  if (hasSupabase()) return rest<Checkin[]>("GET", `checkins?select=${CHECKIN_COLS}&owner=eq.${o}&shared=is.true&approved=is.true&order=created_at.desc&limit=200`);
  return (await listCheckins(o)).filter((c) => c.shared && c.approved).slice(0, 200);
}

/* ---------- Presence ("I'm at ...") ---------- */

export type Presence = { owner: string; who: string; spot: string; updated_at: string };
const PRESENCE = "presence.json";
/** who for the owner's own row; guests use their guest id */
export const OWNER_WHO = "@owner";
const cleanSpot = (s: unknown) => String(s ?? "").replace(/[^a-z0-9-]/gi, "").slice(0, 24);

export async function setPresence(owner: string, who: string, spot: string): Promise<Presence> {
  assertStore();
  const o = ownerQ(owner);
  const w = who === OWNER_WHO ? OWNER_WHO : cleanId(who);
  if (!w) throw new Error("NO_GUEST");
  const row: Presence = { owner: o, who: w, spot: cleanSpot(spot), updated_at: new Date().toISOString() };
  if (hasSupabase()) {
    const rows = await rest<Presence[]>("POST", "presence?on_conflict=owner,who", row, "resolution=merge-duplicates,return=representation");
    return rows[0] ?? row;
  }
  const all = (await readLocal<Presence>(PRESENCE)).filter((p) => !(p.owner === o && p.who === w));
  await writeLocal(PRESENCE, [row, ...all]);
  return row;
}

/** Everyone's latest "I'm at" on an owner's invite, updated in the last `hours` hours */
export async function listPresence(owner: string, hours = 12): Promise<Presence[]> {
  const o = ownerQ(owner);
  const since = new Date(Date.now() - hours * 3600_000).toISOString();
  if (hasSupabase()) return rest<Presence[]>("GET", `presence?select=owner,who,spot,updated_at&owner=eq.${o}&updated_at=gt.${since}&order=updated_at.desc&limit=${MAX_GUESTS}`);
  if (isProd()) return [];
  return (await readLocal<Presence>(PRESENCE)).filter((p) => p.owner === o && p.updated_at > since);
}

async function deletePresence(owner: string, who?: string[]) {
  const o = ownerQ(owner);
  if (hasSupabase()) {
    await rest("DELETE", `presence?owner=eq.${o}${who ? `&who=in.(${who.map(cleanId).filter(Boolean).join(",")})` : ""}`);
    return;
  }
  const gone = who ? new Set(who) : null;
  await writeLocal(PRESENCE, (await readLocal<Presence>(PRESENCE)).filter((p) => !(p.owner === o && (!gone || gone.has(p.who)))));
}

/* ---------- Chat between a guest and the owner ---------- */

export type Chat = { id: number; guest_id: string; owner: string; from_owner: boolean; body: string; seen: boolean; created_at: string };
const CHATS = "chats.json";
const CHAT_COLS = "id,guest_id,owner,from_owner,body,seen,created_at";
export const MAX_CHATS_PER_GUEST = 300;

/** One guest's conversation (oldest first); afterId = only newer messages */
export async function listChat(owner: string, guestId: string, afterId = 0): Promise<Chat[]> {
  const o = ownerQ(owner);
  const gid = cleanId(guestId);
  if (!gid) return [];
  const after = Math.max(0, Math.floor(Number(afterId) || 0));
  if (hasSupabase()) return rest<Chat[]>("GET", `chats?select=${CHAT_COLS}&owner=eq.${o}&guest_id=eq.${gid}&id=gt.${after}&order=id.asc&limit=${MAX_CHATS_PER_GUEST}`);
  if (isProd()) return [];
  return (await readLocal<Chat>(CHATS)).filter((c) => c.owner === o && c.guest_id === gid && c.id > after).sort((a, b) => a.id - b.id);
}

/** Every chat message on an owner's invite, newest first (for the inbox) */
export async function listAllChats(owner: string): Promise<Chat[]> {
  const o = ownerQ(owner);
  if (hasSupabase()) return rest<Chat[]>("GET", `chats?select=${CHAT_COLS}&owner=eq.${o}&order=id.desc&limit=2000`);
  if (isProd()) return [];
  return (await readLocal<Chat>(CHATS)).filter((c) => c.owner === o).sort((a, b) => b.id - a.id);
}

/** How many guest messages the owner hasn't read yet */
export async function unreadForOwner(owner: string): Promise<number> {
  const o = ownerQ(owner);
  if (hasSupabase()) {
    const rows = await rest<{ id: number }[]>("GET", `chats?select=id&owner=eq.${o}&from_owner=is.false&seen=is.false&limit=500`);
    return rows.length;
  }
  if (isProd()) return 0;
  return (await readLocal<Chat>(CHATS)).filter((c) => c.owner === o && !c.from_owner && !c.seen).length;
}

/** How many of the owner's messages this guest hasn't read yet */
export async function unreadForGuest(owner: string, guestId: string): Promise<number> {
  const o = ownerQ(owner);
  const gid = cleanId(guestId);
  if (!gid) return 0;
  if (hasSupabase()) {
    const rows = await rest<{ id: number }[]>("GET", `chats?select=id&owner=eq.${o}&guest_id=eq.${gid}&from_owner=is.true&seen=is.false&limit=100`);
    return rows.length;
  }
  if (isProd()) return 0;
  return (await readLocal<Chat>(CHATS)).filter((c) => c.owner === o && c.guest_id === gid && c.from_owner && !c.seen).length;
}

export async function addChat(owner: string, guestId: string, fromOwner: boolean, body: string): Promise<Chat> {
  assertStore();
  const o = ownerQ(owner);
  const gid = cleanId(guestId);
  const text = cleanMessage(body);
  if (!gid) throw new Error("NO_GUEST");
  if (!text) throw new Error("EMPTY");
  if ((await listChat(o, gid)).length >= MAX_CHATS_PER_GUEST) throw new Error("TOO_MANY");
  const row = { guest_id: gid, owner: o, from_owner: !!fromOwner, body: text, seen: false };
  if (hasSupabase()) return (await rest<Chat[]>("POST", `chats?select=${CHAT_COLS}`, row, "return=representation"))[0];
  const all = await readLocal<Chat>(CHATS);
  const msg: Chat = { ...row, id: all.reduce((n, c) => Math.max(n, c.id), 0) + 1, created_at: new Date().toISOString() };
  await writeLocal(CHATS, [...all, msg]);
  return msg;
}

/** Mark what the other side wrote as read: by the owner (reader = "owner") or by the guest (reader = "guest") */
export async function markChatSeen(owner: string, guestId: string, reader: "owner" | "guest") {
  assertStore();
  const o = ownerQ(owner);
  const gid = cleanId(guestId);
  if (!gid) return;
  const fromOwner = reader === "guest";
  if (hasSupabase()) {
    await rest("PATCH", `chats?owner=eq.${o}&guest_id=eq.${gid}&from_owner=is.${fromOwner}&seen=is.false`, { seen: true });
    return;
  }
  const all = await readLocal<Chat>(CHATS);
  await writeLocal(CHATS, all.map((c) => (c.owner === o && c.guest_id === gid && c.from_owner === fromOwner ? { ...c, seen: true } : c)));
}

/** Turn a failed Supabase call into a cause the admin can act on */
export function storeErrorCause(e: unknown): "noTables" | "noGrants" | "supabaseAuth" | "supabaseDown" | "storeFailed" {
  const m = e instanceof Error ? e.message : String(e);
  if (!m.startsWith("SUPABASE_")) return e instanceof Error && /fetch failed|abort|timeout|ENOTFOUND|ECONN/i.test(m + String(e.cause ?? "")) ? "supabaseDown" : "storeFailed";
  const [, status, code, msg = ""] = m.split("_");
  // A missing column (42703, PGRST204) also means supabase/schema.sql gained something and must be run again
  if (["PGRST205", "42P01", "42703", "PGRST204"].includes(code) || /relation .* does not exist|could not find the table|column .* does not exist/i.test(msg)) return "noTables";
  // 42501 = permission denied on the table; PGRST106 = schema not exposed in the Data API
  if (code === "42501" || code === "PGRST106" || /permission denied|schema must be one of/i.test(msg)) return "noGrants";
  if (status === "401" || status === "403" || /api key|jwt/i.test(msg)) return "supabaseAuth";
  if (status === "404") return "noTables";
  if (status.startsWith("5")) return "supabaseDown";
  return "storeFailed";
}
