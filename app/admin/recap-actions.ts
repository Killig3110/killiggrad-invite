"use server";

/* Server actions for the recap page (after the ceremony), login required, only the logged-in owner's content. */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getInvite, saveInvite } from "@/lib/content";
import type { Recap } from "@/lib/recap";
import { deleteRecapFiles } from "@/lib/store";

/** Save the recap settings and photo list. Photos are matched by id against the saved list (the browser can't add
    or point to files): `deleted` ids are removed and their files deleted; any saved photo the browser didn't know
    about (uploaded from another tab) is kept at the end. */
export async function saveRecap(next: Recap, deleted: string[] = []): Promise<{ ok: true; recap: Recap } | { ok: false }> {
  const { owner } = await requireAdmin();
  try {
    const current = await getInvite(owner);
    const gone = new Set(Array.isArray(deleted) ? deleted.map(String) : []);
    const saved = new Map(current.recap.photos.map((p) => [p.id, p]));
    const sent = Array.isArray(next?.photos) ? next.photos : [];
    const photos = [
      ...sent
        .filter((p) => p && saved.has(p.id) && !gone.has(p.id))
        .map((p) => ({ ...saved.get(p.id)!, caption: String(p.caption ?? ""), hidden: p.hidden === true })),
      ...current.recap.photos.filter((p) => !gone.has(p.id) && !sent.some((x) => x?.id === p.id)),
    ];
    const recap = { ...current.recap, ...next, photos };
    const result = await saveInvite(owner, { ...current, recap });
    revalidatePath("/", "layout");
    const removed = current.recap.photos.filter((p) => gone.has(p.id)).map((p) => p.path);
    if (removed.length) after(() => deleteRecapFiles(removed).catch((e) => console.error("recap photos:", e)));
    return { ok: true, recap: result.recap };
  } catch {
    return { ok: false };
  }
}
