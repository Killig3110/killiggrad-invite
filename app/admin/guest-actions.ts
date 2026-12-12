"use server";

/* Server action cho danh sách khách: tạo link có chữ ký, xem lại, xoá. Đều cần đăng nhập admin. */
import { requireAdmin } from "@/lib/auth";
import { linkSetupProblem, signGuest } from "@/lib/guest-link";
import { addGuests, deleteGuest, listGuests, storeSetupProblem, type StoredGuest } from "@/lib/store";
import type { Guest } from "@/lib/guest";

export type GuestLink = StoredGuest & { token: string };
export type GuestResult = { ok: true; guests: GuestLink[] } | { ok: false; error: string };

const withToken = (g: StoredGuest): GuestLink => ({ ...g, token: signGuest({ ...g, template: g.template || undefined }) });

function errorText(e: unknown) {
  const m = e instanceof Error ? e.message : "";
  if (m === "NO_STORE") return storeSetupProblem() ?? "Chưa lưu được danh sách khách.";
  if (m === "NO_LINK_SECRET") return linkSetupProblem() ?? "Chưa ký được link.";
  return "Không kết nối được nơi lưu danh sách khách, thử lại nhé.";
}

export async function createGuests(list: Guest[]): Promise<GuestResult> {
  await requireAdmin();
  try {
    const items = (Array.isArray(list) ? list : []).slice(0, 200);
    return { ok: true, guests: (await addGuests(items)).map(withToken) };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

export async function loadGuests(): Promise<GuestResult> {
  await requireAdmin();
  try {
    return { ok: true, guests: (await listGuests()).map(withToken) };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

export async function removeGuest(id: string): Promise<GuestResult> {
  await requireAdmin();
  try {
    await deleteGuest(String(id));
    return { ok: true, guests: [] };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}
