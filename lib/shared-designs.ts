/* Shared design gallery ("Mẫu cộng đồng"): an owner offers their HTML design to every account.
   1. Share (/admin/design): a copy is made without the owner's personal info (anonymize): their names, school,
      degree, venue, address, date and time become fields ({{ten}}, {{dia_diem}}...), their photos become photo fields
      ({{anh_chan_dung}}, {{anh_1}}...) so whoever uses it gets their own, and phone / mail / Zalo / Facebook links go.
      JavaScript is kept in the copy only if the owner had it and asks for it.
   2. The main admin reviews it (/admin/gallery): approve without JS, approve with JS (only if the JS scan passes),
      or reject. Nothing is listed before that.
   3. Approved designs are listed for every account with the author's name; "Use" loads the copy as a draft.
      Its JavaScript runs for others only if the main admin approved it: the approved code's fingerprint (js_hash)
      is what lets an account without "Allow JS" keep exactly that code.
   Supabase table shared_designs (supabase/schema.sql), or .data/shared-designs.json locally. Server only. */
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import sanitizeHtml from "sanitize-html";
import type { Invite } from "./invite";
import { buildView } from "./view";
import { cleanCustomHtml } from "./custom-html";
import { canStore, hasSupabase, readLocal, rest, writeLocal } from "./store";

export type SharedStatus = "pending" | "approved" | "rejected";
export type SharedDesign = {
  id: string;
  owner: string;
  author: string;
  title: string;
  html: string;
  scripts: boolean;
  js_hash: string;
  js_approved: boolean;
  status: SharedStatus;
  created_at: string;
  reviewed_at: string | null;
};
export type SharedInfo = Omit<SharedDesign, "html">;

export const MAX_SHARES_PER_OWNER = 5;
const FILE = "shared-designs.json";
const INFO = "id,owner,author,title,scripts,js_hash,js_approved,status,created_at,reviewed_at";
const missingTable = (e: unknown) => /^SUPABASE_\d+_(PGRST205|42P01)_/.test(e instanceof Error ? e.message : "");

/* ---------- Taking the owner's personal info out ---------- */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const PERSONAL_LINK = /^\s*(tel:|mailto:|sms:|https?:\/\/(www\.)?(zalo\.me|m\.me|facebook\.com|fb\.com|messenger\.com|instagram\.com|tiktok\.com|t\.me))/i;
const BLOB = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

/** Texts from the owner's invite (and their names) that may be written in the design, each with its field */
function personalTexts(invite: Invite, names: string[]): [string, string][] {
  const v = buildView(null, invite, "vi");
  const d = Number(v.date.day), m = Number(v.date.month), y = v.date.year;
  const pairs: [string, string][] = [
    [invite.graduate.name, "{{ten}}"],
    [invite.graduate.shortName, "{{ten_goi}}"],
    ...names.map((n) => [n, "{{ten_goi}}"] as [string, string]),
    [invite.graduate.school, "{{truong}}"],
    [invite.graduate.degree, "{{nganh}}"],
    [invite.event.venue, "{{dia_diem}}"],
    [invite.event.address, "{{dia_chi}}"],
    [v.date.short, "{{ngay}}"],
    [`${d}/${m}/${y}`, "{{ngay}}"],
    [`${v.date.day}.${v.date.month}.${y}`, "{{ngay}}"],
    [`${v.date.day} . ${v.date.month} . ${y}`, "{{ngay}}"],
    [`${d} tháng ${m} năm ${y}`, "{{ngay}}"],
    [v.date.time, "{{gio}}"],
  ];
  // Longest first, so "Huỳnh Thanh Duy" goes before "Thanh Duy"; at least 3 characters so "a" never matches
  return pairs.map(([a, b]) => [a.normalize("NFC").trim(), b] as [string, string]).filter(([a]) => a.length >= 3).sort((a, b) => b[0].length - a[0].length);
}

/** A copy of the design without the owner's personal info (see the top of this file). Returns cleaned HTML. */
export function anonymize(html: string, invite: Invite, names: string[], keepScripts: boolean): string {
  const pairs = personalTexts(invite, names);
  const swapText = (s: string) => pairs.reduce((acc, [a, b]) => acc.split(esc(a)).join(b).split(a).join(b), s.normalize("NFC"));
  let photo = 0;
  const photoField = () => (photo++ === 0 ? "{{anh_chan_dung}}" : `{{anh_${Math.min(photo - 1, 16)}}}`);
  // Photos: ours on Blob, large inline ones, and anything else that isn't a field yet become photo fields
  const isPhoto = (src: string) => !!src && !src.startsWith("{{") && !src.startsWith("#") && (BLOB.test(src) || (/^data:image\//i.test(src) ? src.length > 3000 : !/^data:/i.test(src)));
  const pass = sanitizeHtml(html, {
    allowedTags: false,
    allowedAttributes: false,
    allowVulnerableTags: true,
    parser: { lowerCaseAttributeNames: true, lowerCaseTags: true },
    textFilter: (text) => swapText(text),
    transformTags: {
      "*": (tagName, attribs) => {
        const out: Record<string, string> = {};
        for (const [k, val] of Object.entries(attribs)) out[k] = k === "style" || k.startsWith("on") ? val : swapText(val);
        if (tagName === "a" && out.href && PERSONAL_LINK.test(out.href)) out.href = "#";
        if (tagName === "img" && isPhoto(out.src ?? "")) out.src = photoField();
        return { tagName, attribs: out };
      },
    },
  });
  // CSS backgrounds, then names inside <style> text (e.g. content: "Thanh Duy")
  const css = pass.replace(/url\((["']?)([^"')]+)\1\)/gi, (m, _q, src: string) => (isPhoto(src.trim()) && !/fonts\.gstatic\.com/i.test(src) ? `url("${photoField()}")` : m));
  return cleanCustomHtml(css, { scripts: keepScripts }).html;
}

/* ---------- JavaScript fingerprint ---------- */

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
/** sha256 of every script and on...="" handler in (cleaned) HTML, in order; "" when there is none */
export function jsSignature(html: string): string {
  const parts = [
    ...[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]),
    ...[...html.matchAll(/\s(on[a-z]+)="([^"]*)"/gi)].map((m) => `${m[1]}=${decode(m[2])}`),
  ];
  return parts.length ? createHash("sha256").update(parts.join("\u0000")).digest("hex") : "";
}

/* ---------- Storage ---------- */

async function all(): Promise<SharedDesign[]> {
  return readLocal<SharedDesign>(FILE);
}

/** Without html. status = only those; owner = only theirs */
export async function listShared(f: { status?: SharedStatus; owner?: string } = {}): Promise<SharedInfo[]> {
  if (!canStore()) return [];
  try {
    if (hasSupabase()) {
      const q = [`select=${INFO}`, "order=created_at.desc", "limit=200"];
      if (f.status) q.push(`status=eq.${f.status}`);
      if (f.owner) q.push(`owner=eq.${encodeURIComponent(f.owner)}`);
      return await rest<SharedInfo[]>("GET", `shared_designs?${q.join("&")}`);
    }
    return (await all())
      .filter((d) => (!f.status || d.status === f.status) && (!f.owner || d.owner === f.owner))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(({ html: _h, ...info }) => info);
  } catch (e) {
    if (missingTable(e)) return [];
    throw e;
  }
}

export async function getShared(id: string): Promise<SharedDesign | null> {
  const clean = id.replace(/[^A-Za-z0-9]/g, "").slice(0, 24);
  if (!clean || !canStore()) return null;
  try {
    if (hasSupabase()) return (await rest<SharedDesign[]>("GET", `shared_designs?id=eq.${clean}&select=*`))[0] ?? null;
    return (await all()).find((d) => d.id === clean) ?? null;
  } catch {
    return null;
  }
}

export async function createShared(d: Pick<SharedDesign, "owner" | "author" | "title" | "html" | "scripts">): Promise<SharedInfo> {
  if (!canStore()) throw new Error("noStore");
  const mine = (await listShared({ owner: d.owner })).filter((x) => x.status !== "rejected");
  if (mine.length >= MAX_SHARES_PER_OWNER) throw new Error("tooMany");
  const row: SharedDesign = {
    id: randomBytes(9).toString("base64url").replace(/[^A-Za-z0-9]/g, "x"),
    owner: d.owner,
    author: d.author.slice(0, 60),
    title: d.title.slice(0, 80),
    html: d.html,
    scripts: d.scripts,
    js_hash: d.scripts ? jsSignature(d.html) : "",
    js_approved: false,
    status: "pending",
    created_at: new Date().toISOString(),
    reviewed_at: null,
  };
  if (hasSupabase()) await rest("POST", "shared_designs", row, "return=minimal");
  else await writeLocal(FILE, [...(await all()), row]);
  const { html: _h, ...info } = row;
  return info;
}

/** Main admin's review. jsApproved only counts with status approved and a copy that has JavaScript. */
export async function reviewShared(id: string, status: SharedStatus, jsApproved: boolean) {
  const cur = await getShared(id);
  if (!cur) throw new Error("notFound");
  const patch = { status, js_approved: status === "approved" && jsApproved && cur.scripts, reviewed_at: new Date().toISOString() };
  if (hasSupabase()) return void (await rest("PATCH", `shared_designs?id=eq.${cur.id}`, patch, "return=minimal"));
  await writeLocal(FILE, (await all()).map((d) => (d.id === cur.id ? { ...d, ...patch } : d)));
}

/** Delete: the owner their own, the main admin any (owner = null) */
export async function deleteShared(id: string, owner: string | null) {
  const cur = await getShared(id);
  if (!cur || (owner !== null && cur.owner !== owner)) throw new Error("notFound");
  if (hasSupabase()) return void (await rest("DELETE", `shared_designs?id=eq.${cur.id}`));
  await writeLocal(FILE, (await all()).filter((d) => d.id !== cur.id));
}

/** Delete every share of an account (lib/purge.ts) */
export async function deleteSharedOf(owner: string) {
  if (!canStore()) return;
  if (hasSupabase()) return void (await rest("DELETE", `shared_designs?owner=eq.${encodeURIComponent(owner)}`).catch((e) => { if (!missingTable(e)) throw e; }));
  await writeLocal(FILE, (await all()).filter((d) => d.owner !== owner));
}

/** Fingerprints of JavaScript the main admin approved in the gallery (once per request) */
export const approvedJsHashes = cache(async (): Promise<Set<string>> => {
  if (!canStore()) return new Set();
  try {
    const rows = hasSupabase()
      ? await rest<{ js_hash: string }[]>("GET", "shared_designs?status=eq.approved&js_approved=is.true&select=js_hash")
      : (await all()).filter((d) => d.status === "approved" && d.js_approved);
    return new Set(rows.map((r) => r.js_hash).filter(Boolean));
  } catch {
    return new Set();
  }
});

/** Whether this cleaned HTML's JavaScript is exactly code the main admin approved in the gallery */
export async function jsApprovedFor(html: string) {
  const sig = jsSignature(html);
  return !!sig && (await approvedJsHashes()).has(sig);
}
