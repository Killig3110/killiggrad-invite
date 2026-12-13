"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startAccountSession, startSession } from "@/lib/auth";
import { clearFailures, loginBlocked, recordFailure } from "@/lib/login-guard";
import { checkAccount } from "@/lib/accounts";
import { cleanUsername, isNewName, MAIN_LOGIN, MAIN_OWNER, nameKey } from "@/lib/owner";
import { deleteOwnerData, deleteRecapFiles, listGuests } from "@/lib/store";
import { defaultsFor, getInvite, normalize, saveInvite } from "@/lib/content";
import { gapsFor } from "@/lib/requirements";
import { adminLang } from "@/lib/admin-lang";
import { adminText } from "@/lib/admin-dict";
import type { Invite } from "@/lib/invite";
import { cleanupPhotos } from "@/lib/photo-cleanup";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function clientIp() {
  const h = await headers();
  // On Vercel, x-forwarded-for is set by Vercel, so clients can't spoof it
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const ip = await clientIp();
  const t = adminText[await adminLang()].login;
  const pw = String(form.get("password") ?? "").slice(0, 200);
  const user = cleanUsername(form.get("username"));
  // No username, or "admin": the main admin (ADMIN_PASSWORD). Otherwise a friend's account.
  const main = !user || user === MAIN_LOGIN;
  const who = main ? MAIN_LOGIN : user;
  if (await loginBlocked(ip, who)) {
    await sleep(800);
    return t.blocked;
  }
  const account = main ? null : await checkAccount(user, pw);
  if (main ? !checkPassword(pw) : !account) {
    await recordFailure(ip, who);
    await sleep(800); // slows down password guessing
    return t.wrong;
  }
  await clearFailures(ip, who);
  if (account) await startAccountSession(account);
  else await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export type SaveResult =
  | { ok: true; invite: Invite; wiped?: number }
  | { ok: false; error: string; rename?: { from: string; to: string; guests: number } };

/** Save the invite content.
    Friend accounts: once they have made guest links, giving the graduate a different name (accents, case and spaces
    don't count) wipes every guest, link, reply, wish, chat and check-in photo of that account. The first try returns
    `rename` instead of saving; the editor then asks them to type the new name, and sends it back as confirmName.
    This keeps one account to one graduate, so an account lent to someone else would cost the owner all their guests. */
export async function save(data: unknown, confirmName?: string): Promise<SaveResult> {
  const { owner } = await requireAdmin();
  try {
    // The ceremony-day plan (/admin/day) and the recap (/admin/recap) are edited elsewhere: keep the saved ones,
    // not the copies this page loaded
    const current = await getInvite(owner);
    const draft = normalize({ ...(data && typeof data === "object" ? data : {}), day: current.day, recap: current.recap }, defaultsFor(owner), owner);
    // Nothing half-filled goes live: the default style must show without empty spots
    const gaps = gapsFor(draft, draft.template);
    if (gaps.length) return { ok: false, error: adminText[await adminLang()].editor.saveMissing(gaps.length) };
    let wiped = 0;
    if (owner !== MAIN_OWNER && isNewName(current.graduate.name, draft.graduate.name)) {
      const guests = (await listGuests(owner)).length;
      if (guests > 0) {
        if (nameKey(confirmName) !== nameKey(draft.graduate.name)) {
          const t = adminText[await adminLang()].editor;
          return { ok: false, error: t.renameAsk, rename: { from: current.graduate.name, to: draft.graduate.name, guests } };
        }
        await deleteOwnerData(owner);
        // A new graduate: the old one's recap photos go too
        await deleteRecapFiles(current.recap.photos.map((p) => p.path)).catch(() => {});
        draft.recap = { ...draft.recap, photos: [], cover: "" };
        wiped = guests;
      }
    }
    const invite = await saveInvite(owner, draft);
    revalidatePath("/", "layout");
    after(() => cleanupPhotos(owner, current, invite).catch((e) => console.error("photo cleanup:", e)));
    if (wiped) revalidatePath("/admin", "layout");
    return { ok: true, invite, wiped };
  } catch (e) {
    const t = adminText[await adminLang()].editor;
    const msg = e instanceof Error && e.message === "NO_STORE" ? t.saveNoStore : t.saveFail;
    return { ok: false, error: msg };
  }
}
