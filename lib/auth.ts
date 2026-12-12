/* Đăng nhập admin bằng một mật khẩu đặt trong biến môi trường ADMIN_PASSWORD (Vercel > Settings > Environment Variables).
   Cookie phiên được ký bằng SESSION_SECRET (khoá riêng, không suy ra từ mật khẩu) và hết hạn sau 7 ngày.
   Đổi ADMIN_PASSWORD hoặc SESSION_SECRET là mọi phiên cũ hết hiệu lực. */
import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "kg_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 ngày
export const MIN_PASSWORD = 16;
export const MIN_SECRET = 32;

const password = () => process.env.ADMIN_PASSWORD ?? "";
const secret = () => process.env.SESSION_SECRET ?? "";

/** null = đã cấu hình đủ; còn không thì là lời nhắc cần sửa gì trên Vercel */
export function adminSetupProblem(): string | null {
  if (!password()) return "Chưa đặt mật khẩu admin (biến ADMIN_PASSWORD).";
  if (password().length < MIN_PASSWORD) return `Mật khẩu admin (ADMIN_PASSWORD) cần ít nhất ${MIN_PASSWORD} ký tự.`;
  if (secret().length < MIN_SECRET) return `Chưa đặt khoá phiên SESSION_SECRET (chuỗi ngẫu nhiên, ít nhất ${MIN_SECRET} ký tự).`;
  return null;
}
export const adminConfigured = () => adminSetupProblem() === null;

function same(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

const hmac = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

/* Token = "<giây tạo>.<chữ ký>". Chữ ký gồm cả dấu vân tay của mật khẩu, nên đổi mật khẩu là token cũ hỏng,
   nhưng cookie không chứa gì để dò ngược ra mật khẩu. */
function sign(issuedAt: number) {
  return hmac(`kg-admin-v2|${issuedAt}|${hmac("pw|" + password())}`);
}

function verify(token: string) {
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!m) return false; // gồm cả cookie kiểu cũ: phải đăng nhập lại
  const issuedAt = Number(m[1]);
  const age = Math.floor(Date.now() / 1000) - issuedAt;
  if (age < -60 || age > MAX_AGE) return false; // cho lệch giờ 1 phút
  return same(m[2], sign(issuedAt));
}

export function checkPassword(input: string) {
  return adminConfigured() && same(input, password());
}

export async function isAdmin() {
  const v = (await cookies()).get(COOKIE)?.value; // đọc cookie trước để trang luôn chạy động
  if (!adminConfigured()) return false;
  return !!v && verify(v);
}

/** Dùng ở đầu mọi trang, server action và API của admin */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/dang-nhap");
}

export async function startSession() {
  const issuedAt = Math.floor(Date.now() / 1000);
  (await cookies()).set(COOKIE, `${issuedAt}.${sign(issuedAt)}`, {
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

/* ---------- Giới hạn số lần sai mật khẩu ----------
   Mỗi IP sai 5 lần trong 15 phút thì bị chặn tới hết 15 phút đó. Bộ đếm nằm trong bộ nhớ của từng máy chủ
   (Vercel có thể chạy nhiều máy cùng lúc) nên chỉ là lớp phụ. Lớp chính là mật khẩu dài ít nhất 16 ký tự. */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map<string, { count: number; until: number }>();

export function loginBlocked(ip: string) {
  const f = fails.get(ip);
  if (!f) return false;
  if (Date.now() > f.until) {
    fails.delete(ip);
    return false;
  }
  return f.count >= MAX_FAILS;
}

export function recordFailure(ip: string) {
  const now = Date.now();
  const f = fails.get(ip);
  if (!f || now > f.until) fails.set(ip, { count: 1, until: now + WINDOW_MS });
  else f.count++;
  if (fails.size > 5000) for (const [k, v] of fails) if (now > v.until) fails.delete(k); // dọn rác
}

export function clearFailures(ip: string) {
  fails.delete(ip);
}
