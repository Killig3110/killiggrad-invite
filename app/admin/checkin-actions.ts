"use server";

/* Server action for check-in photos in the admin. Requires the admin session. */
import { requireAdmin } from "@/lib/auth";
import { signal } from "@/lib/live";
import { deleteCheckin } from "@/lib/store";

export async function removeCheckin(id: number): Promise<boolean> {
  const { owner } = await requireAdmin();
  try {
    await deleteCheckin(owner, id);
    signal(owner, ["day", "admin"]);
    return true;
  } catch {
    return false;
  }
}
