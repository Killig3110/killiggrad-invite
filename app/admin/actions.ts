"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, clearFailures, endSession, loginBlocked, recordFailure, requireAdmin, startSession } from "@/lib/auth";
import { saveInvite } from "@/lib/content";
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
  if (!checkPassword(pw)) {
    recordFailure(ip);
    await sleep(800); // slows down password guessing
    return t.wrong;
  }
  clearFailures(ip);
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export type SaveResult = { ok: true; invite: Invite } | { ok: false; error: string };

export async function save(data: unknown): Promise<SaveResult> {
  await requireAdmin();
  try {
    const invite = await saveInvite(data);
    revalidatePath("/", "layout");
    return { ok: true, invite };
  } catch (e) {
    const t = adminText[await adminLang()].editor;
    const msg = e instanceof Error && e.message === "NO_STORE" ? t.saveNoStore : t.saveFail;
    return { ok: false, error: msg };
  }
}
