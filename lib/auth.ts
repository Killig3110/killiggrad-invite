/* Đăng nhập admin bằng một mật khẩu đặt trong biến môi trường ADMIN_PASSWORD (Vercel > Settings > Environment Variables).
   Cookie chỉ chứa HMAC của mật khẩu, đổi mật khẩu là mọi phiên cũ hết hiệu lực. */
import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "kg_admin";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 ngày

export const adminConfigured = () => (process.env.ADMIN_PASSWORD ?? "").length >= 6;

function sessionToken() {
  return createHmac("sha256", process.env.ADMIN_PASSWORD!).update("killiggrad-admin-v1").digest("hex");
}
function same(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

export function checkPassword(input: string) {
  return adminConfigured() && same(input, process.env.ADMIN_PASSWORD!);
}

export async function isAdmin() {
  const v = (await cookies()).get(COOKIE)?.value; // đọc cookie trước để trang luôn chạy động
  if (!adminConfigured()) return false;
  return !!v && same(v, sessionToken());
}

/** Dùng ở đầu mọi trang, server action và API của admin */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/dang-nhap");
}

export async function startSession() {
  (await cookies()).set(COOKIE, sessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}
