/* Removes photos from Vercel Blob once no invite uses them, so the free storage stays light:
   - photos taken out of an invite (replaced portrait/stamp/map, photos removed from the album) when it is saved;
   - uploads that never made it into a saved invite (uploaded, then replaced or abandoned), after a grace period,
     so a draft kept in the browser for a few days doesn't lose its photos.
   Only files in the owner's own upload folder (lib/owner.ts uploadPrefix) are touched, and never one that any
   invite (the main one or a friend's) still points to. Runs after the save answers (next/server after). Server only. */
import "server-only";
import { del, list } from "@vercel/blob";
import { listAccounts } from "./accounts";
import { getInvite, hasBlob } from "./content";
import type { Invite } from "./invite";
import { MAIN_OWNER, uploadPrefix } from "./owner";
import { allCustomHtml } from "./custom-store";
import { blobUrlsIn } from "./custom-html";

const FRIENDS_DIR = uploadPrefix("x").replace(/x\/$/, ""); // "photos/u/"
const GRACE_MS = 3 * 24 * 60 * 60 * 1000; // unsaved uploads younger than this are kept

export const photosOf = (inv: Invite) =>
  [inv.photos.portrait.src, inv.photos.stamp, ...inv.photos.gallery.map((g) => g.src), inv.day.mapImage].filter((u): u is string => !!u);

const pathOf = (url: string) => {
  try {
    const u = new URL(url);
    return /\.blob\.vercel-storage\.com$/.test(u.hostname) ? decodeURIComponent(u.pathname.slice(1)) : null;
  } catch {
    return null;
  }
};

/** Whether a Blob path is in this owner's own folder (the main folder "photos/" holds friends' "photos/u/<name>/") */
export const inOwnFolder = (owner: string, p: string) =>
  p.startsWith(uploadPrefix(owner)) && (owner !== MAIN_OWNER || !p.startsWith(FRIENDS_DIR));

/** Paths of every photo any invite uses, with `saved` standing in for the owner's own invite */
async function pathsInUse(owner: string, saved: Invite) {
  const owners = [MAIN_OWNER, ...(await listAccounts()).map((a) => a.username)].filter((o) => o !== owner);
  const invites = [saved, ...(await Promise.all(owners.map((o) => getInvite(o))))];
  // Images uploaded for an imported HTML design (lib/custom-html.ts) count as used too
  const designs = (await allCustomHtml()).flatMap(blobUrlsIn);
  return new Set([...invites.flatMap(photosOf), ...designs].map(pathOf).filter((p): p is string => !!p));
}

/** Delete the owner's photos that `before` used and `saved` no longer does, plus old unused uploads. Returns how many. */
export async function cleanupPhotos(owner: string, before: Invite, saved: Invite): Promise<number> {
  if (!hasBlob()) return 0;
  const used = await pathsInUse(owner, saved);
  const drop = new Map<string, string>(); // path -> url
  for (const url of photosOf(before)) {
    const p = pathOf(url);
    if (p && inOwnFolder(owner, p) && !used.has(p)) drop.set(p, url);
  }
  const now = Date.now();
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: uploadPrefix(owner), cursor, limit: 1000 });
    for (const b of page.blobs) {
      if (!inOwnFolder(owner, b.pathname) || used.has(b.pathname)) continue;
      if (now - new Date(b.uploadedAt).getTime() > GRACE_MS) drop.set(b.pathname, b.url);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const urls = [...drop.values()];
  for (let i = 0; i < urls.length; i += 100) await del(urls.slice(i, i + 100));
  return urls.length;
}
