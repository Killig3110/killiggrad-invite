"use server";

/* Server action for check-in photos in the admin. Requires the admin session. */
import { requireAdmin } from "@/lib/auth";
import { deleteCheckin } from "@/lib/store";

export async function removeCheckin(id: number): Promise<boolean> {
  const me = await requireAdmin();
  try {
    await deleteCheckin(me.id, id);
    return true;
  } catch {
    return false;
  }
}
