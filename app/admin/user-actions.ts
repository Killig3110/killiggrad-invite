"use server";

/* Accounts for friends: only the owner can add, reset, lock and delete. Anyone logged in as a friend can change
   their own password. Passwords are never sent back except the one just set, so the owner can pass it on. */
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireOwner, startSession } from "@/lib/auth";
import {
  checkMember,
  createAccount,
  listAccounts,
  MIN_MEMBER_PASSWORD,
  removeAccount,
  setDisabled,
  setPassword,
  validId,
  type Account,
  type AccountError,
} from "@/lib/accounts";
import { deleteInvite, saveInvite, starterInvite } from "@/lib/content";
import { deleteOwnerData } from "@/lib/store";

export type UsersError = AccountError | "failed";
export type UsersResult = { ok: true; accounts: Account[]; password?: string; id?: string } | { ok: false; error: UsersError };

/** Easy to read aloud and type on a phone: no 0/O, 1/l/I */
function newPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = randomBytes(12);
  let s = "";
  for (const x of b) s += chars[x % chars.length];
  return s.slice(0, 4) + "-" + s.slice(4, 8) + "-" + s.slice(8, 12);
}

const failed = (e: unknown): UsersResult => {
  console.error("accounts:", e instanceof Error ? e.message : e);
  return { ok: false, error: e instanceof Error && e.message === "NO_STORE" ? "noStore" : "failed" };
};

export async function suggestPassword() {
  await requireOwner();
  return newPassword();
}

export async function addAccount(input: { name: string; id: string; password: string }): Promise<UsersResult> {
  await requireOwner();
  try {
    const password = String(input.password ?? "");
    const r = await createAccount({ id: String(input.id ?? ""), name: String(input.name ?? ""), password });
    if (typeof r === "string") return { ok: false, error: r };
    // Start their invite from a neutral template with their name, not the owner's text and photos
    await saveInvite(starterInvite(r.name), r.id).catch(() => {});
    revalidatePath("/admin/users");
    return { ok: true, accounts: await listAccounts(), password, id: r.id };
  } catch (e) {
    return failed(e);
  }
}

export async function resetPassword(id: string): Promise<UsersResult> {
  await requireOwner();
  try {
    const password = newPassword();
    const err = await setPassword(String(id), password);
    if (err) return { ok: false, error: err };
    return { ok: true, accounts: await listAccounts(), password, id: String(id) };
  } catch (e) {
    return failed(e);
  }
}

export async function lockAccount(id: string, locked: boolean): Promise<UsersResult> {
  await requireOwner();
  try {
    await setDisabled(String(id), locked === true);
    return { ok: true, accounts: await listAccounts() };
  } catch (e) {
    return failed(e);
  }
}

export async function deleteAccount(id: string): Promise<UsersResult> {
  await requireOwner();
  const aid = String(id);
  if (!validId(aid)) return { ok: false, error: "badId" };
  try {
    await deleteOwnerData(aid); // guests, replies, opens, check-in photos
    await deleteInvite(aid);
    await removeAccount(aid);
    return { ok: true, accounts: await listAccounts() };
  } catch (e) {
    return failed(e);
  }
}

/* ---------- A friend changing their own password ---------- */
export type PasswordResult = { ok: true } | { ok: false; error: "wrong" | "shortPassword" | "owner" | "failed" };

export async function changeOwnPassword(current: string, next: string): Promise<PasswordResult> {
  const me = await requireAdmin();
  if (me.role === "owner") return { ok: false, error: "owner" };
  if (String(next ?? "").length < MIN_MEMBER_PASSWORD) return { ok: false, error: "shortPassword" };
  try {
    if (!(await checkMember(me.id, String(current ?? "").slice(0, 200)))) return { ok: false, error: "wrong" };
    const err = await setPassword(me.id, String(next));
    if (err) return { ok: false, error: err === "shortPassword" ? "shortPassword" : "failed" };
    // The version went up, which signs out every device; keep this one signed in
    await startSession(me.id, me.ver + 1);
    return { ok: true };
  } catch {
    return { ok: false, error: "failed" };
  }
}
