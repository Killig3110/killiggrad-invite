import { canSave, getInvite, hasBlob } from "@/lib/content";
import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import Editor from "./Editor";

export default async function Page() {
  const { owner } = await requireAdmin();
  const [invite, lang] = await Promise.all([getInvite(owner), adminLang()]);
  return <Editor lang={lang} owner={owner} initial={invite} store={hasBlob() ? "blob" : canSave() ? "local" : "none"} />;
}
