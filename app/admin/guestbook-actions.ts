"use server";

/* Server actions for guestbook moderation. All require the admin session. */
import { requireAdmin } from "@/lib/auth";
import { deleteMessage, setMessageApproved } from "@/lib/store";

export async function approveMessage(id: number, approved: boolean): Promise<boolean> {
  const me = await requireAdmin();
  try {
    await setMessageApproved(me.id, id, approved === true);
    return true;
  } catch {
    return false;
  }
}

export async function removeMessage(id: number): Promise<boolean> {
  const me = await requireAdmin();
  try {
    await deleteMessage(me.id, id);
    return true;
  } catch {
    return false;
  }
}
