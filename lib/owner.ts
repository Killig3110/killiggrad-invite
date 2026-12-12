/* Who an invite belongs to. Works on both the server and in the browser.
   - The main admin (ADMIN_PASSWORD) owns the invite at "/": owner id "main".
   - Each friend account owns the invite at "/<username>": the owner id is the username.
   Usernames can't be changed later: everything the account stores (guests, replies, photos, content) is filed under it. */

export const MAIN_OWNER = "main";
/** Login name of the main admin on the login form (an empty name works too) */
export const MAIN_LOGIN = "admin";

/** Paths already used by the site, so no account can take them */
const RESERVED = new Set([
  MAIN_OWNER,
  MAIN_LOGIN,
  "api",
  "og",
  "calendar",
  "admin-preview",
  "photos",
  "uploads",
  "static",
  "public",
  "favicon",
  "icon",
  "apple-icon",
  "robots",
  "sitemap",
  "login",
  "logout",
  "next",
]);

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 24;

/** Lower case, a-z 0-9 and "-" only */
export const cleanUsername = (s: unknown) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, USERNAME_MAX);

/** null = fine; otherwise why the username can't be used */
export function usernameProblem(s: string): "short" | "chars" | "reserved" | null {
  if (s.length < USERNAME_MIN || s.length > USERNAME_MAX) return "short";
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(s) || s.includes("--")) return "chars";
  if (RESERVED.has(s)) return "reserved";
  return null;
}

/** Owner id of a public path segment, or null when it can't be an account */
export const ownerFromSegment = (seg: string) => {
  const u = cleanUsername(seg);
  return u === seg && !usernameProblem(u) ? u : null;
};

/** Address of an owner's invite: "/" for the main admin, "/<username>" for a friend */
export const invitePath = (owner: string) => (owner === MAIN_OWNER ? "/" : `/${owner}`);
/** The owner of the invite at this path ("/" = main) */
export const ownerOfPath = (path: string) => (path === "/" ? MAIN_OWNER : path.replace(/^\//, ""));
/** Where an owner's uploaded photos go on Vercel Blob: a friend's under their own folder, so deleting the account
    can remove them all (lib/purge.ts) and the upload route can check nobody writes into someone else's */
export const uploadPrefix = (owner: string) => (owner === MAIN_OWNER ? "photos/" : `photos/u/${owner}/`);

/** A name with accents, case and extra spaces ignored, so fixing "Huynh" into "Huỳnh" isn't a new name */
export const nameKey = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Whether a friend account changing the graduate's name from a to b counts as a new name (see app/admin/actions.ts save) */
export const isNewName = (a: unknown, b: unknown) => nameKey(a) !== nameKey(b);
