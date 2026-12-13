"use server";

/* Server actions for accounts. Managing users needs the main admin; changing your own password needs a friend login. */
import { endOtherMainSessions, getSession, requireAdmin, requireMain, startAccountSession } from "@/lib/auth";
import {
  cancelAccountDelete,
  checkAccount,
  createAccount,
  getAccount,
  MIN_ACCOUNT_PASSWORD,
  randomPassword,
  scheduleAccountDelete,
  setAccountDisabled,
  setAccountPassword,
  setDeviceSession,
  type AccountError,
  type AccountInfo,
} from "@/lib/accounts";
import { setJsAllowed } from "@/lib/custom-store";

export type UserError = AccountError | "failed";
export type UserResult = { ok: true; account?: AccountInfo; password?: string; deleteAt?: string } | { ok: false; error: UserError };

const CODES: UserError[] = ["noStore", "short", "chars", "reserved", "taken", "weakPassword", "tooMany", "notFound", "needsSchema"];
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

/** Let a friend keep the JavaScript in their own HTML design (still scanned and sandboxed), or take it back */
export async function setUserJs(username: string, allowed: boolean): Promise<UserResult> {
  await requireMain();
  try {
    const a = await getAccount(String(username ?? ""));
    if (!a) return { ok: false, error: "notFound" };
    await setJsAllowed(a.username, allowed === true);
    return { ok: true };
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

/** Delete an account: closed at once (no login, invite and links don't open), purged with everything it stored after
    DELETE_AFTER_DAYS by lib/purge.ts. Restorable until then with restoreUser. */
export async function removeUser(username: string): Promise<UserResult> {
  await requireMain();
  try {
    const a = await getAccount(String(username ?? ""));
    if (!a) return { ok: false, error: "notFound" };
    return { ok: true, deleteAt: await scheduleAccountDelete(a.username) };
  } catch (e) {
    return fail(e);
  }
}

/** Cancel a delete that hasn't happened yet */
export async function restoreUser(username: string): Promise<UserResult> {
  await requireMain();
  try {
    await cancelAccountDelete(String(username ?? ""));
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Sign one of a friend's devices out (phone or computer) */
export async function signOutDevice(username: string, kind: string): Promise<UserResult> {
  await requireMain();
  if (kind !== "phone" && kind !== "computer") return { ok: false, error: "failed" };
  try {
    const a = await getAccount(String(username ?? ""));
    if (!a) return { ok: false, error: "notFound" };
    await setDeviceSession(a, kind, null);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Main admin: sign out every other device logged in as the main admin */
export async function signOutOtherMain(): Promise<UserResult> {
  const me = await requireMain();
  if (!me.sid) return { ok: false, error: "failed" };
  try {
    await endOtherMainSessions(me.sid);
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
