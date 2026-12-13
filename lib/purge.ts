/* Deleting a friend's account for good, DELETE_AFTER_DAYS after the main admin pressed Delete (lib/accounts.ts).
   Removes everything the account stored, to keep the free storage tiers light:
   - recap photos from after the ceremony (lib/recap.ts);
   - guests and, through them, RSVPs, wishes, opens, chats and check-in photos (lib/store.ts deleteOwnerData);
   - photos uploaded to Vercel Blob: the account's folder (photos/u/<username>/) and any older upload its invite
     still points to, unless the main invite uses it too;
   - the invite content and the account itself.
   Runs when the main admin opens /admin/users and once a day from Vercel Cron (app/api/cron/purge). Server only. */
import "server-only";
import { del, list } from "@vercel/blob";
import { rm } from "node:fs/promises";
import path from "node:path";
import { deleteAccountRow, listAccountsWithDelete } from "./accounts";
import { deleteInvite, getInvite, hasBlob } from "./content";
import { deleteOwnerData, deleteRecapFiles } from "./store";
import { deleteCustom } from "./custom-store";
import { deleteSharedOf } from "./shared-designs";
import { MAIN_OWNER, uploadPrefix } from "./owner";
import { photosOf } from "./photo-cleanup";
import { purgeOldRequests } from "./account-requests";


async function deletePhotos(owner: string) {
  const mine = photosOf(await getInvite(owner));
  const main = new Set(photosOf(await getInvite(MAIN_OWNER)));
  const loose = mine.filter((u) => !main.has(u));
  if (hasBlob()) {
    const urls = loose.filter((u) => /^https:\/\/[^/]+\.blob\.vercel-storage\.com\//.test(u));
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: uploadPrefix(owner), cursor, limit: 1000 });
      urls.push(...page.blobs.map((b) => b.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    for (let i = 0; i < urls.length; i += 100) await del(urls.slice(i, i + 100)).catch(() => {});
    return;
  }
  if (process.env.NODE_ENV === "production") return;
  // Local dev: uploads live in public/uploads/
  for (const u of loose) {
    if (u.startsWith("/uploads/") && !u.includes("..")) await rm(path.join(process.cwd(), "public", u), { force: true });
  }
}

/** Remove one account and everything it stored. Not for the main admin. */
export async function purgeAccount(owner: string) {
  if (owner === MAIN_OWNER) return;
  await deleteOwnerData(owner);
  // Recap photos (private bucket, listed in the invite content): before the content goes
  await deleteRecapFiles((await getInvite(owner)).recap.photos.map((p) => p.path)).catch((e) => console.error("purge recap:", e));
  await deletePhotos(owner).catch((e) => console.error("purge photos:", e));
  await deleteInvite(owner);
  await deleteCustom(owner).catch((e) => console.error("purge design:", e));
  await deleteSharedOf(owner).catch((e) => console.error("purge shared designs:", e));
  await deleteAccountRow(owner);
}

/** Purge every account whose delete time has passed. Returns the usernames removed. */
export async function purgeDueAccounts(): Promise<string[]> {
  // Old account requests from the home page go too (they hold strangers' contact details)
  await purgeOldRequests().catch((e) => console.error("purge requests:", e));
  const now = new Date().toISOString();
  const due = (await listAccountsWithDelete()).filter((a) => a.delete_at && a.delete_at <= now);
  const done: string[] = [];
  for (const a of due) {
    try {
      await purgeAccount(a.username);
      done.push(a.username);
    } catch (e) {
      console.error("purge:", a.username, e);
    }
  }
  return done;
}
