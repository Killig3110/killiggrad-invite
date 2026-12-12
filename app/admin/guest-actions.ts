"use server";

/* Server actions for the guest list: create signed links, list, delete. All require a login and only touch the
   logged-in owner's guests. */
import { requireAdmin } from "@/lib/auth";
import { linkSetupProblem, signGuest } from "@/lib/guest-link";
import { addGuests, deleteGuest, listGuests, storeErrorCause, storeSetupProblem, type StoredGuest } from "@/lib/store";
import type { Guest } from "@/lib/guest";
import { isLang } from "@/lib/i18n";

export type GuestLink = StoredGuest & { token: string };
/** Error codes; the generator shows them in the admin's language (lib/admin-dict.ts, gen.errors) */
export type GuestError = "noLinkSecret" | "noSupabase" | "badSupabaseUrl" | "badSupabaseKey" | "noTables" | "noGrants" | "supabaseAuth" | "supabaseDown" | "storeFailed";
export type GuestResult = { ok: true; guests: GuestLink[] } | { ok: false; error: GuestError };

const withToken = (g: StoredGuest): GuestLink => ({
  ...g,
  token: signGuest({ ...g, template: g.template || undefined, lang: isLang(g.lang) ? g.lang : undefined }, g.owner),
});

function errorText(e: unknown): GuestError {
  const m = e instanceof Error ? e.message : "";
  if (m === "NO_STORE") return storeSetupProblem() ?? "storeFailed";
  if (m === "NO_LINK_SECRET") return linkSetupProblem() ?? "storeFailed";
  console.error("guest store:", m);
  return storeErrorCause(e);
}

export async function createGuests(list: Guest[]): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  try {
    const items = (Array.isArray(list) ? list : []).slice(0, 200);
    return { ok: true, guests: (await addGuests(owner, items)).map(withToken) };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

export async function loadGuests(): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  try {
    return { ok: true, guests: (await listGuests(owner)).map(withToken) };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

export async function removeGuest(id: string): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  try {
    await deleteGuest(owner, String(id));
    return { ok: true, guests: [] };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}
