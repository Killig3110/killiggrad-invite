"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, clearFailures, endSession, loginBlocked, recordFailure, requireAdmin, startSession } from "@/lib/auth";
import { saveInvite } from "@/lib/content";
import type { Invite } from "@/lib/invite";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function clientIp() {
  const h = await headers();
  // Trên Vercel, x-forwarded-for do Vercel đặt lại nên khách không giả được
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const ip = await clientIp();
  if (loginBlocked(ip)) {
    await sleep(800);
    return "Sai quá nhiều lần. Đợi 15 phút rồi thử lại nhé.";
  }
  const pw = String(form.get("password") ?? "").slice(0, 200);
  if (!checkPassword(pw)) {
    recordFailure(ip);
    await sleep(800); // làm chậm việc dò mật khẩu
    return "Sai mật khẩu.";
  }
  clearFailures(ip);
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/dang-nhap");
}

export type SaveResult = { ok: true; invite: Invite } | { ok: false; error: string };

export async function save(data: unknown): Promise<SaveResult> {
  await requireAdmin();
  try {
    const invite = await saveInvite(data);
    revalidatePath("/", "layout");
    return { ok: true, invite };
  } catch (e) {
    const msg = e instanceof Error && e.message === "NO_STORE" ? "Chưa kết nối Vercel Blob nên chưa lưu được (xem hướng dẫn ở đầu trang)." : "Lưu không được, thử lại nhé.";
    return { ok: false, error: msg };
  }
}
