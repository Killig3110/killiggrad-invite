/* Friend accounts (main admin only): create, reset password, lock, delete. */
import { adminLang } from "@/lib/admin-lang";
import { requireMain } from "@/lib/auth";
import { listAccounts, type AccountInfo } from "@/lib/accounts";
import { canStore } from "@/lib/store";
import Users from "./Users";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireMain();
  const lang = await adminLang();
  let accounts: AccountInfo[] | null = null;
  let failed = false;
  if (canStore()) {
    try {
      accounts = await listAccounts();
    } catch (e) {
      console.error("accounts:", e instanceof Error ? e.message : e);
      failed = true;
    }
  }
  return <Users lang={lang} initial={accounts} failed={failed} />;
}
