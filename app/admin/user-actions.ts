"use server";

/* Server actions for accounts. Managing users needs the main admin; changing your own password needs a friend login. */
import { getSession, requireAdmin, requireMain, startAccountSession } from "@/lib/auth";
import {
  checkAccount,
  createAccount,
  deleteAccountRow,
  getAccount,
  MIN_ACCOUNT_PASSWORD,
  randomPassword,
  setAccountDisabled,
  setAccountPassword,
  type AccountError,
  type AccountInfo,
} from "@/lib/accounts";
import { deleteInvite } from "@/lib/content";
import { deleteOwnerData } from "@/lib/store";

export type UserError = AccountError | "failed";
export type UserResult = { ok: true; account?: AccountInfo; password?: string } | { ok: false; error: UserError };

const CODES: UserError[] = ["noStore", "short", "chars", "reserved", "taken", "weakPassword", "tooMany", "notFound"];
function fail(e: unknown): UserResult {
  const m = e instanceof Error ? e.message : "";
  if ((CODES as string[]).includes(m)) return { ok: false, error: m as UserError };
  console.error("accounts:", m);
  return { ok: false, error: "failed" };
}

export async function addUser(username: string, displayName: string, password: string): Promise<UserResult> {
  await requireMain();
  try {
    const pw = String(password ?? "") || randomPassword();
    const account = await createAccount(String(username ?? ""), String(displayName ?? ""), pw);
    return { ok: true, account, password: pw };
  } catch (e) {
    return fail(e);
  }
}

export async function resetUserPassword(username: string): Promise<UserResult> {
  await requireMain();
  try {
    const pw = randomPassword();
    await setAccountPassword(String(username ?? ""), pw);
    return { ok: true, password: pw };
  } catch (e) {
    return fail(e);
  }
}

export async function setUserLocked(username: string, locked: boolean): Promise<UserResult> {
  await requireMain();
  try {
    await setAccountDisabled(String(username ?? ""), locked === true);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Delete an account with everything it stored: guests (and their replies, messages, opens, photos) and its invite content */
export async function removeUser(username: string): Promise<UserResult> {
  await requireMain();
  try {
    const a = await getAccount(String(username ?? ""));
    if (!a) return { ok: false, error: "notFound" };
    await setAccountDisabled(a.username, true); // closes the invite while the data is being removed
    await deleteOwnerData(a.username);
    await deleteInvite(a.username);
    await deleteAccountRow(a.username);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export type PasswordResult = { ok: true } | { ok: false; error: "wrong" | "weak" | "mismatch" | "failed" };

/** A friend changes their own password. This device stays logged in; others are signed out. */
export async function changeMyPassword(current: string, next: string, again: string): Promise<PasswordResult> {
  const s = await requireAdmin();
  if (s.main) return { ok: false, error: "failed" };
  const pw = String(next ?? "");
  if (pw !== String(again ?? "")) return { ok: false, error: "mismatch" };
  if (pw.length < MIN_ACCOUNT_PASSWORD || pw.length > 200) return { ok: false, error: "weak" };
  try {
    if (!(await checkAccount(s.owner, String(current ?? "")))) return { ok: false, error: "wrong" };
    await setAccountPassword(s.owner, pw);
    const a = await getAccount(s.owner);
    if (a && (await getSession())) await startAccountSession(a);
    return { ok: true };
  } catch {
    return { ok: false, error: "failed" };
  }
}
