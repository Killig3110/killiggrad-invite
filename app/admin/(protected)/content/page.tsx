import { canSave, getInvite, hasBlob } from "@/lib/content";
import { adminLang } from "@/lib/admin-lang";
import Editor from "./Editor";

export default async function Page() {
  const [invite, lang] = await Promise.all([getInvite(), adminLang()]);
  return <Editor lang={lang} initial={invite} store={hasBlob() ? "blob" : canSave() ? "local" : "none"} />;
}
