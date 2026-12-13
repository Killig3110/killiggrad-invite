/* Friend accounts (main admin only): create, reset password, lock, delete (3 days to restore). */
import { adminLang } from "@/lib/admin-lang";
import { countMainSessions, requireMain } from "@/lib/auth";
import { listAccounts, type AccountInfo } from "@/lib/accounts";
import { purgeDueAccounts } from "@/lib/purge";
import { canStore } from "@/lib/store";
import { jsAllowedOwners } from "@/lib/custom-store";
import Users from "./Users";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireMain();
  const lang = await adminLang();
  let accounts: AccountInfo[] | null = null;
  let failed = false;
  let purged = 0;
  if (canStore()) {
    try {
      // Accounts past their 3 days are removed for good here too (besides the daily cron)
      purged = (await purgeDueAccounts().catch(() => [])).length;
      accounts = await listAccounts();
    } catch (e) {
      console.error("accounts:", e instanceof Error ? e.message : e);
      failed = true;
    }
  }
  const [mainSessions, js] = await Promise.all([countMainSessions(), jsAllowedOwners()]);
  return <Users lang={lang} initial={accounts} failed={failed} purged={purged} mainSessions={mainSessions} jsAllowed={[...js]} />;
}
