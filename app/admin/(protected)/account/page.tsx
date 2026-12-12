/* Change your own password (friends' accounts). The owner's password lives in ADMIN_PASSWORD. */
import { requireAdmin } from "@/lib/auth";
import { adminLang } from "@/lib/admin-lang";
import { MIN_MEMBER_PASSWORD } from "@/lib/accounts";
import Account from "./Account";

export default async function Page() {
  const [me, lang] = await Promise.all([requireAdmin(), adminLang()]);
  return <Account lang={lang} user={me.role === "owner" ? null : me.id} minPassword={MIN_MEMBER_PASSWORD} />;
}
