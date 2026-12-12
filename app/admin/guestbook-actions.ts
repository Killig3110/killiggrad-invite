"use server";

/* Server actions for guestbook moderation. All require the admin session. */
import { requireAdmin } from "@/lib/auth";
import { deleteMessage, setMessageApproved } from "@/lib/store";

export async function approveMessage(id: number, approved: boolean): Promise<boolean> {
  await requireAdmin();
  try {
    await setMessageApproved(id, approved === true);
    return true;
  } catch {
    return false;
  }
}

export async function removeMessage(id: number): Promise<boolean> {
  await requireAdmin();
  try {
    await deleteMessage(id);
    return true;
  } catch {
    return false;
  }
}
