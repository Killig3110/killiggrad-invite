import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { canStore, listMessages, type Message } from "@/lib/store";
import Moderation from "./Moderation";

export default async function Page() {
  const [me, lang] = await Promise.all([requireAdmin(), adminLang()]);
  let messages: Message[] | null = null;
  if (canStore()) {
    try {
      messages = await listMessages({ owner: me.id });
    } catch {
      messages = null;
    }
  }
  return <Moderation lang={lang} initial={messages} />;
}
