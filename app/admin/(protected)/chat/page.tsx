/* Private messages from guests: a list of conversations and the open one. */
import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { canStore } from "@/lib/store";
import { loadInbox } from "../../day-actions";
import Inbox from "./Inbox";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  await requireAdmin();
  const [lang, inbox, sp] = await Promise.all([adminLang(), canStore() ? loadInbox() : null, searchParams]);
  return <Inbox lang={lang} initial={inbox} open={typeof sp.g === "string" ? sp.g : ""} />;
}
