/* After the ceremony: recap mode, thank-you note, ceremony photos (lib/recap.ts). */
import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { getInvite } from "@/lib/content";
import { invitePath } from "@/lib/owner";
import { recapActive, recapFrom } from "@/lib/recap";
import { canStore } from "@/lib/store";
import RecapAdmin from "./RecapAdmin";

export const dynamic = "force-dynamic";

export default async function Page() {
  const { owner } = await requireAdmin();
  const [lang, invite] = await Promise.all([adminLang(), getInvite(owner)]);
  return (
    <RecapAdmin
      lang={lang}
      owner={owner}
      initial={invite.recap}
      path={invitePath(owner)}
      english={invite.en.on}
      autoFrom={recapFrom(invite.event.start)}
      activeNow={recapActive(invite.recap, invite.event.start)}
      store={canStore()}
      template={invite.template}
    />
  );
}
