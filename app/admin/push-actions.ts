"use server";

/* Server actions for push notifications on the owner's devices (lib/push.ts). All require a login. */
import { requireAdmin } from "@/lib/auth";
import { adminLang } from "@/lib/admin-lang";
import { deletePushSub, pushPublicKey, savePushSub, testPush } from "@/lib/push";

/** The public key to subscribe with; null = push isn't available (no Supabase) */
export async function pushKey(): Promise<string | null> {
  await requireAdmin();
  return pushPublicKey().catch(() => null);
}

export async function subscribePush(sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }): Promise<boolean> {
  const { owner } = await requireAdmin();
  try {
    await savePushSub(owner, sub, await adminLang());
    return true;
  } catch {
    return false;
  }
}

export async function unsubscribePush(endpoint: string): Promise<void> {
  const { owner } = await requireAdmin();
  await deletePushSub(owner, endpoint).catch(() => {});
}

export async function sendTestPush(): Promise<void> {
  const { owner } = await requireAdmin();
  await testPush(owner, await adminLang()).catch(() => {});
}
