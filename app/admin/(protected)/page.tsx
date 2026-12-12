import { getInvite } from "@/lib/content";
import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { linkSetupProblem } from "@/lib/guest-link";
import { storeSetupProblem } from "@/lib/store";
import Generator from "../Generator";
import { initials } from "@/lib/invite";

export default async function Page() {
  const me = await requireAdmin();
  const [invite, lang] = await Promise.all([getInvite(me.id), adminLang()]);
  // Missing Vercel settings (admin only). Local dev has a throwaway key and .data files, so no hints there.
  const problems = process.env.NODE_ENV === "production" ? [linkSetupProblem(), storeSetupProblem()].filter((p) => p !== null) : [];
  return (
    <Generator shareTemplate={invite.shareTemplate} shareTemplateEn={invite.en.shareTemplate || invite.shareTemplate} lang={lang} problems={problems} monogram={initials(invite.graduate.name)} owner={me.id} />
  );
}
