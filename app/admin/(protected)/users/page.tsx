/* Owner only: friends' accounts. */
import { requireOwner } from "@/lib/auth";
import { adminLang } from "@/lib/admin-lang";
import { listAccounts, MIN_MEMBER_PASSWORD, type Account } from "@/lib/accounts";
import { storeErrorCause } from "@/lib/store";
import Users from "./Users";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireOwner();
  const lang = await adminLang();
  let accounts: Account[] | null = null;
  try {
    accounts = await listAccounts();
  } catch (e) {
    console.error("accounts:", storeErrorCause(e), e instanceof Error ? e.message : e);
  }
  return <Users lang={lang} initial={accounts} minPassword={MIN_MEMBER_PASSWORD} />;
}
