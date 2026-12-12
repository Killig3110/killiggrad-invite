"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { saveInvite } from "@/lib/content";
import type { Invite } from "@/lib/invite";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const pw = String(form.get("password") ?? "");
  if (!checkPassword(pw)) {
    await new Promise((r) => setTimeout(r, 800)); // làm chậm việc dò mật khẩu
    return "Sai mật khẩu.";
  }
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
