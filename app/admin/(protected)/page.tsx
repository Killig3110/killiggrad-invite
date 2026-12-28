import { getInvite } from "@/lib/content";
import { adminLang } from "@/lib/admin-lang";
import { linkSetupProblem } from "@/lib/guest-link";
import { storeSetupProblem } from "@/lib/store";
import Generator from "../Generator";
import { initials } from "@/lib/invite";
import { requireAdmin } from "@/lib/auth";
import { invitePath } from "@/lib/owner";
import { readyTemplates } from "@/lib/requirements";
import { getCustom } from "@/lib/custom-store";
import { buildView } from "@/lib/view";

export default async function Page() {
  const { owner } = await requireAdmin();
  const [invite, lang, design] = await Promise.all([getInvite(owner), adminLang(), getCustom(owner).catch(() => null)]);
  const day = (l: "vi" | "en") => {
    const d = buildView(null, invite, l, owner).date;
    return `${d.weekday}, ${d.short} · ${d.time} ${d.daypart}`;
  };
  // Missing Vercel settings (admin only). Local dev has a throwaway key and .data files, so no hints there.
  const problems = process.env.NODE_ENV === "production" ? [linkSetupProblem(), storeSetupProblem()].filter((p) => p !== null) : [];
  return (
    <Generator path={invitePath(owner)} shareTemplate={invite.shareTemplate} shareTemplateEn={invite.en.shareTemplate || invite.shareTemplate} lang={lang} problems={problems} monogram={initials(invite.graduate.name)} ready={readyTemplates(invite)} defaultTemplate={invite.template} english={invite.en.on} host={invite.graduate.shortName} ownDesign={!!design?.enabled && !!design.html} when={{ vi: day("vi"), en: day("en") }} />
  );
}
