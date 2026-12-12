/* Your account: where your invite is, and (friends) changing your password. */
import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { invitePath } from "@/lib/owner";
import AccountForm from "./AccountForm";

export default async function Page() {
  const session = await requireAdmin();
  return <AccountForm lang={await adminLang()} name={session.name} main={session.main} path={invitePath(session.owner)} />;
}
