"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { checkPassword, clearFailures, endSession, loginBlocked, recordFailure, requireAdmin, startAccountSession, startSession } from "@/lib/auth";
import { checkAccount } from "@/lib/accounts";
import { cleanUsername, MAIN_LOGIN } from "@/lib/owner";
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
  if (loginBlocked(ip)) {
    await sleep(800);
    return t.blocked;
  }
  const pw = String(form.get("password") ?? "").slice(0, 200);
  const user = cleanUsername(form.get("username"));
  // No username, or "admin": the main admin (ADMIN_PASSWORD). Otherwise a friend's account.
  const main = !user || user === MAIN_LOGIN;
  const account = main ? null : await checkAccount(user, pw);
  if (main ? !checkPassword(pw) : !account) {
    recordFailure(ip);
    await sleep(800); // slows down password guessing
    return t.wrong;
  }
  clearFailures(ip);
  if (account) await startAccountSession(account);
  else await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export type SaveResult = { ok: true; invite: Invite } | { ok: false; error: string };

export async function save(data: unknown): Promise<SaveResult> {
  const { owner } = await requireAdmin();
  try {
    // The ceremony-day plan is edited at /admin/day: keep the saved one, not the copy this page loaded
    const current = await getInvite(owner);
    const draft = normalize({ ...(data && typeof data === "object" ? data : {}), day: current.day }, defaultsFor(owner));
    // Nothing half-filled goes live: the default style must show without empty spots
    const gaps = gapsFor(draft, draft.template);
    if (gaps.length) return { ok: false, error: adminText[await adminLang()].editor.saveMissing(gaps.length) };
    const invite = await saveInvite(owner, draft);
    revalidatePath("/", "layout");
    after(() => cleanupPhotos(owner, current, invite).catch((e) => console.error("photo cleanup:", e)));
    return { ok: true, invite };
  } catch (e) {
    const t = adminText[await adminLang()].editor;
    const msg = e instanceof Error && e.message === "NO_STORE" ? t.saveNoStore : t.saveFail;
    return { ok: false, error: msg };
  }
}
