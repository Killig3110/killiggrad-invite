"use server";

/* Server actions for guestbook moderation. All require a login and only touch the logged-in owner's messages. */
import { requireAdmin } from "@/lib/auth";
import { signal } from "@/lib/live";
import { deleteMessage, setMessageApproved } from "@/lib/store";

export async function approveMessage(id: number, approved: boolean): Promise<boolean> {
  const { owner } = await requireAdmin();
  try {
    await setMessageApproved(owner, id, approved === true);
    signal(owner, ["wish"]);
    return true;
  } catch {
    return false;
  }
}

export async function removeMessage(id: number): Promise<boolean> {
  const { owner } = await requireAdmin();
  try {
    await deleteMessage(owner, id);
    signal(owner, ["wish"]);
    return true;
  } catch {
    return false;
  }
}
