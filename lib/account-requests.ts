/* Account requests sent from the public home page ("Xin tài khoản", app/RequestDialog.tsx).
   Stored in the Supabase table account_requests (local dev: .data/account-requests.json), readable only with the
   secret key on the server. The main admin sees them at /admin/users, creates the account from one, or dismisses it.
   Requests hold a stranger's contact details, so they are kept short and deleted REQUEST_KEEP_DAYS after they were
   sent (lib/purge.ts). Server only. */
import "server-only";
import { randomBytes } from "node:crypto";
import { canStore, hasSupabase, readLocal, rest, writeLocal } from "./store";
import { cleanUsername } from "./owner";
import { isLang, type Lang } from "./i18n";

export type RequestStatus = "new" | "done" | "dismissed";
export type AccountRequest = {
  id: string;
  name: string;
  username: string;
  school: string;
  ceremony: string;
  contact: string;
  note: string;
  lang: Lang;
  status: RequestStatus;
  created_at: string;
};
export type RequestInput = Pick<AccountRequest, "name" | "username" | "school" | "ceremony" | "contact" | "note">;

export const REQUEST_KEEP_DAYS = 60;
/** Open requests at most; past this new ones are refused until the admin handles some (stops a flood filling the DB) */
const MAX_OPEN = 100;
const FILE = "account-requests.json";
const COLS = "id,name,username,school,ceremony,contact,note,lang,status,created_at";
export const LIMITS = { name: 60, school: 80, ceremony: 40, contact: 120, note: 500 } as const;

const isProd = () => process.env.NODE_ENV === "production";
/** One line of plain text: no control characters, collapsed spaces, cut to n */
const line = (v: unknown, n: number) =>
  String(v ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);
const text = (v: unknown, n: number) =>
  String(v ?? "")
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f​-‏‪-‮⁦-⁩]/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, n);

export type RequestError = "name" | "contact" | "full" | "noStore";

/** Clean what the visitor typed. Throws a RequestError code when a required field is missing. */
export function cleanRequest(input: Partial<Record<keyof RequestInput, unknown>>): RequestInput {
  const r: RequestInput = {
    name: line(input.name, LIMITS.name),
    username: cleanUsername(input.username),
    school: line(input.school, LIMITS.school),
    ceremony: line(input.ceremony, LIMITS.ceremony),
    contact: line(input.contact, LIMITS.contact),
    note: text(input.note, LIMITS.note),
  };
  if (r.name.length < 2) throw new Error("name");
  if (r.contact.length < 5) throw new Error("contact");
  return r;
}

async function all(): Promise<AccountRequest[]> {
  if (hasSupabase()) return rest<AccountRequest[]>("GET", `account_requests?select=${COLS}&order=created_at.desc&limit=300`);
  if (isProd()) return [];
  return (await readLocal<AccountRequest>(FILE)).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export const listRequests = all;

export async function countOpen(): Promise<number> {
  return (await all()).filter((r) => r.status === "new").length;
}

/** Save a request. The same contact sending again while their request is still open just updates it. */
export async function addRequest(r: RequestInput, lang: Lang): Promise<{ id: string; fresh: boolean }> {
  if (!canStore()) throw new Error("noStore");
  const rows = await all();
  const open = rows.filter((x) => x.status === "new");
  const same = open.find((x) => x.contact.toLowerCase() === r.contact.toLowerCase());
  if (same) {
    await update(same.id, { ...r, lang });
    return { id: same.id, fresh: false };
  }
  if (open.length >= MAX_OPEN) throw new Error("full");
  const row: AccountRequest = { id: randomBytes(9).toString("base64url"), ...r, lang: isLang(lang) ? lang : "vi", status: "new", created_at: new Date().toISOString() };
  if (hasSupabase()) await rest("POST", "account_requests", row, "return=minimal");
  else await writeLocal(FILE, [row, ...rows]);
  return { id: row.id, fresh: true };
}

const idQ = (id: string) => String(id ?? "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24);

async function update(id: string, patch: Partial<AccountRequest>) {
  const i = idQ(id);
  if (!i) return;
  if (hasSupabase()) {
    await rest("PATCH", `account_requests?id=eq.${i}`, patch, "return=minimal");
    return;
  }
  await writeLocal(FILE, (await readLocal<AccountRequest>(FILE)).map((r) => (r.id === i ? { ...r, ...patch } : r)));
}

export async function setRequestStatus(id: string, status: RequestStatus) {
  if (!canStore()) throw new Error("noStore");
  await update(id, { status });
}

export async function deleteRequest(id: string) {
  if (!canStore()) throw new Error("noStore");
  const i = idQ(id);
  if (!i) return;
  if (hasSupabase()) await rest("DELETE", `account_requests?id=eq.${i}`);
  else await writeLocal(FILE, (await readLocal<AccountRequest>(FILE)).filter((r) => r.id !== i));
}

/** Delete requests older than REQUEST_KEEP_DAYS (they hold strangers' contact details). Returns how many. */
export async function purgeOldRequests(): Promise<number> {
  if (!canStore()) return 0;
  const before = new Date(Date.now() - REQUEST_KEEP_DAYS * 86400000).toISOString();
  if (hasSupabase()) {
    const gone = await rest<{ id: string }[]>("DELETE", `account_requests?created_at=lt.${before}&select=id`, undefined, "return=representation");
    return gone?.length ?? 0;
  }
  const rows = await readLocal<AccountRequest>(FILE);
  const keep = rows.filter((r) => r.created_at >= before);
  if (keep.length !== rows.length) await writeLocal(FILE, keep);
  return rows.length - keep.length;
}
