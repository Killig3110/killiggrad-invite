import { adminLang } from "@/lib/admin-lang";
import { canStore, listMessages, type Message } from "@/lib/store";
import Moderation from "./Moderation";

export default async function Page() {
  const lang = await adminLang();
  let messages: Message[] | null = null;
  if (canStore()) {
    try {
      messages = await listMessages();
    } catch {
      messages = null;
    }
  }
  return <Moderation lang={lang} initial={messages} />;
}
