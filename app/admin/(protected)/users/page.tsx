/* Friend accounts (main admin only): requests from the home page, create, reset password, lock, delete (3 days to restore). */
import { adminLang } from "@/lib/admin-lang";
import { countMainSessions, requireMain } from "@/lib/auth";
import { listAccounts, type AccountInfo } from "@/lib/accounts";
import { purgeDueAccounts } from "@/lib/purge";
import { canStore } from "@/lib/store";
import { jsAllowedOwners } from "@/lib/custom-store";
import { listRequests, type AccountRequest } from "@/lib/account-requests";
import Users from "./Users";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireMain();
  const lang = await adminLang();
  let accounts: AccountInfo[] | null = null;
  let failed = false;
  let purged = 0;
  let requests: AccountRequest[] | null = [];
  if (canStore()) {
    try {
      // Accounts past their 3 days are removed for good here too (besides the daily cron)
      purged = (await purgeDueAccounts().catch(() => [])).length;
      accounts = await listAccounts();
      // null = table missing (schema.sql not run again yet); the rest of the page still works
      requests = await listRequests().catch(() => null);
    } catch (e) {
      console.error("accounts:", e instanceof Error ? e.message : e);
      failed = true;
    }
  }
  const [mainSessions, js] = await Promise.all([countMainSessions(), jsAllowedOwners()]);
  return <Users lang={lang} initial={accounts} failed={failed} purged={purged} mainSessions={mainSessions} jsAllowed={[...js]} requests={requests} />;
}
