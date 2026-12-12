/* Link khách có chữ ký. Chỉ chạy trên server.
   ?to=<mã>.<chữ ký>
   - mã = base64url(UTF-8 "danh xưng|tên|mẫu|id khách"), giống bản cũ nhưng thêm id khách ở cuối.
   - chữ ký = 12 ký tự đầu của HMAC-SHA256(GUEST_LINK_SECRET, mã). Ai sửa tên trong link thì chữ ký sai
     và thiệp hiện lời chào chung, không hiện chữ người đó tự gõ.
   GUEST_LINK_SECRET tách riêng khỏi SESSION_SECRET để đổi khoá đăng nhập admin không làm hỏng link đã gửi. */
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { clean, decodeGuest, encodeGuest, type Guest } from "./guest";

export const MIN_LINK_SECRET = 32;
const SIG_LEN = 12;
const isProd = () => process.env.NODE_ENV === "production";
const secret = () => process.env.GUEST_LINK_SECRET ?? "";

/** null = đã đủ cấu hình; còn không thì là lời nhắc cần sửa gì trên Vercel */
export function linkSetupProblem(): string | null {
  if (secret().length >= MIN_LINK_SECRET) return null;
  return `Chưa đặt khoá ký link khách GUEST_LINK_SECRET (chuỗi ngẫu nhiên, ít nhất ${MIN_LINK_SECRET} ký tự). Thiếu khoá này thì mọi link trên trang thật chỉ hiện lời chào chung.`;
}

/* Chạy trên máy mà chưa đặt khoá thì dùng khoá tạm, để thử được trang admin. Production thì không bao giờ. */
const key = () => (secret().length >= MIN_LINK_SECRET ? secret() : isProd() ? "" : "khoa-tam-chi-dung-tren-may-dev-0000");

function sig(payload: string) {
  return createHmac("sha256", key()).update("kg-guest-v1|" + payload).digest("base64url").slice(0, SIG_LEN);
}

export type SignedGuest = Guest & { id: string };

/** Tạo mã ?to= có chữ ký cho một khách đã lưu (có id) */
export function signGuest(g: SignedGuest) {
  if (!key()) throw new Error("NO_LINK_SECRET");
  const payload = encodeGuest(g.prefix, g.name, g.template ?? "", g.id);
  return `${payload}.${sig(payload)}`;
}

/** Đọc mã ?to=. Sai chữ ký, thiếu chữ ký hoặc thiếu khoá thì trả null (thiệp hiện lời chào chung). */
export function verifyGuestToken(token: string): SignedGuest | null {
  const m = /^([A-Za-z0-9_-]{1,240})\.([A-Za-z0-9_-]{12})$/.exec(token);
  if (!m || !key()) return null;
  const a = Buffer.from(m[2]);
  const b = Buffer.from(sig(m[1]));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const g = decodeGuest(m[1]);
  return g?.id ? (g as SignedGuest) : null;
}

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Khách từ link. Chỉ tin link có chữ ký. Link gõ tay ?ten= chỉ chạy khi thử trên máy. */
export function guestFromParams(p: Params): SignedGuest | Guest | null {
  const to = first(p.to);
  if (to) return verifyGuestToken(to);
  if (isProd()) return null;
  const ten = clean(first(p.ten));
  const mau = clean(first(p.mau)).replace(/[^a-z0-9-]/g, "") || undefined;
  return ten ? { prefix: clean(first(p.xh)), name: ten, template: mau } : null;
}
