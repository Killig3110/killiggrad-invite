"use server";

/* Server actions for the guest list: create signed links, list, delete. All require a login and only touch the
   logged-in owner's guests. */
import { requireAdmin } from "@/lib/auth";
import { linkSetupProblem, signGuest } from "@/lib/guest-link";
import { OPEN_LINK, addGuests, bumpGuestLink, deleteGuest, deleteGuests, listGuests, sentMarksStored, setGuestsSent, setGuestTemplate, setGuestTemplates, storeErrorCause, storeSetupProblem, type StoredGuest } from "@/lib/store";
import type { Guest } from "@/lib/guest";
import { isLang } from "@/lib/i18n";
import { templateOptions } from "@/lib/templates-meta";

export type GuestLink = StoredGuest & { token: string };
/** Error codes; the generator shows them in the admin's language (lib/admin-dict.ts, gen.errors) */
export type GuestError = "noLinkSecret" | "noSupabase" | "badSupabaseUrl" | "badSupabaseKey" | "noTables" | "noGrants" | "supabaseAuth" | "supabaseDown" | "storeFailed" | "needsSchema";
export type GuestResult = { ok: true; guests: GuestLink[]; /** sent marks are stored on the account */ sentSync?: boolean } | { ok: false; error: GuestError };

const withToken = (g: StoredGuest): GuestLink => ({
  ...g,
  token: signGuest({ ...g, template: g.template || undefined, lang: isLang(g.lang) ? g.lang : undefined, v: g.link_v ?? 1 }, g.owner),
});

function errorText(e: unknown): GuestError {
  const m = e instanceof Error ? e.message : "";
  if (m === "NO_STORE") return storeSetupProblem() ?? "storeFailed";
  if (m === "NEEDS_SCHEMA") return "needsSchema";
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

/** An open link: one link for many people (lib/store.ts joinOpenLink). name = how the card greets them. */
export async function createOpenLink(name: string, template: string, lang: string): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  const tpl = String(template ?? "");
  if (tpl && !templateOptions.some((o) => o.id === tpl)) return { ok: false, error: "storeFailed" };
  try {
    const made = await addGuests(owner, [{ prefix: "", name: String(name ?? ""), template: tpl || undefined, lang: isLang(lang) && lang !== "vi" ? lang : undefined }], OPEN_LINK);
    return { ok: true, guests: made.map(withToken) };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

export async function loadGuests(): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  try {
    const guests = (await listGuests(owner, { withOpen: true })).map(withToken);
    return { ok: true, guests, sentSync: sentMarksStored() };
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

/** Delete many guests at once (the list's "Select to delete"), with their replies, wishes, chat and photos */
export async function removeGuests(ids: string[]): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  try {
    await deleteGuests(owner, (Array.isArray(ids) ? ids : []).slice(0, 2000).map(String));
    return { ok: true, guests: [] };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

/** Revoke a guest's link: the link already sent stops working (the invite shows the generic greeting) and the
    guest gets a new one. Their RSVP, wishes and photos stay. */
export async function reissueGuest(id: string): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  try {
    const g = await bumpGuestLink(owner, String(id));
    return g ? { ok: true, guests: [withToken(g)] } : { ok: false, error: "storeFailed" };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

/** Give a guest another template ("" = the invite's default). Their link stays the same guest and version, so the
    link already sent opens the new template; the returned link is just re-signed with it. */
export async function changeGuestTemplate(id: string, template: string): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  const tpl = String(template ?? "");
  if (tpl && !templateOptions.some((o) => o.id === tpl)) return { ok: false, error: "storeFailed" };
  try {
    const g = await setGuestTemplate(owner, String(id), tpl);
    return g ? { ok: true, guests: [withToken(g)] } : { ok: false, error: "storeFailed" };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

/** Templates for many guests at once (the list's "change all" and "random for all"); same rules as one guest */
export async function changeGuestTemplates(items: { id: string; template: string }[]): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  const list = (Array.isArray(items) ? items : []).slice(0, 2000).map((x) => ({ id: String(x?.id ?? ""), template: String(x?.template ?? "") }));
  if (list.some((x) => x.template && !templateOptions.some((o) => o.id === x.template))) return { ok: false, error: "storeFailed" };
  try {
    return { ok: true, guests: (await setGuestTemplates(owner, list)).map(withToken) };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

/** Mark guests as sent (or not) on the account, so every device sees the same marks */
export async function markGuestsSent(ids: string[], sent: boolean): Promise<GuestResult> {
  const { owner } = await requireAdmin();
  try {
    await setGuestsSent(owner, (Array.isArray(ids) ? ids : []).slice(0, 2000).map(String), !!sent);
    return { ok: true, guests: [] };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}
