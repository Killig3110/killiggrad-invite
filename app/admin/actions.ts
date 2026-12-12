"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, clearFailures, endSession, loginBlocked, recordFailure, requireAdmin, startSession } from "@/lib/auth";
import { saveInvite } from "@/lib/content";
import { checkMember } from "@/lib/accounts";
import { adminLang } from "@/lib/admin-lang";
import { adminText } from "@/lib/admin-dict";
import type { Invite } from "@/lib/invite";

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
  const user = String(form.get("username") ?? "").trim().toLowerCase().slice(0, 60);
  // The owner leaves the username empty (or types "admin") and uses ADMIN_PASSWORD; friends use their account
  const owner = (!user || user === "admin") && checkPassword(pw);
  const member = owner || !user || user === "admin" ? null : await checkMember(user, pw);
  if (!owner && !member) {
    recordFailure(ip);
    await sleep(800); // slows down password guessing
    return t.wrong;
  }
  clearFailures(ip);
  if (member) await startSession(member.id, member.ver);
  else await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export type SaveResult = { ok: true; invite: Invite } | { ok: false; error: string };

export async function save(data: unknown): Promise<SaveResult> {
  const me = await requireAdmin();
  try {
    const invite = await saveInvite(data, me.id);
    revalidatePath("/", "layout");
    return { ok: true, invite };
  } catch (e) {
    const t = adminText[await adminLang()].editor;
    const msg = e instanceof Error && e.message === "NO_STORE" ? t.saveNoStore : t.saveFail;
    return { ok: false, error: msg };
  }
}
