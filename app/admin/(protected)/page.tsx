import { getInvite } from "@/lib/content";
import { adminLang } from "@/lib/admin-lang";
import Generator from "../Generator";

export default async function Page() {
  const [invite, lang] = await Promise.all([getInvite(), adminLang()]);
  return <Generator shareTemplate={invite.shareTemplate} shareTemplateEn={invite.en.shareTemplate || invite.shareTemplate} lang={lang} />;
}
