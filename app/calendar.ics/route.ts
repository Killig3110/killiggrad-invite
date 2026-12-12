/* .ics calendar file for iPhone/iPad Calendar, Outlook and other calendar apps.
   On iPhone, Safari shows "Add to Calendar" for this link; desktops and Android download the file and open it. */
import { getInvite } from "@/lib/content";
import { buildIcs, calendarEvent } from "@/lib/calendar";
import { siteUrl } from "@/lib/site";
import { common, pickLang } from "@/lib/i18n";
import { localizeInvite } from "@/lib/view";
import { ownerActive } from "@/lib/accounts";
import { invitePath, MAIN_OWNER, ownerFromSegment } from "@/lib/owner";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const lang = pickLang(sp.get("lang"));
  // ?u=<username> = a friend's invite (lib/owner.ts)
  const u = sp.get("u");
  const owner = u ? ownerFromSegment(u) : MAIN_OWNER;
  if (!owner || !(await ownerActive(owner))) return new Response("Not found", { status: 404 });
  const invite = localizeInvite(await getInvite(owner), lang);
  const body = buildIcs(calendarEvent(invite, lang), { url: siteUrl.origin + (owner === MAIN_OWNER ? "" : invitePath(owner)), lang });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // inline: Safari on iPhone opens the "Add to Calendar" sheet instead of saving to Files
      "Content-Disposition": `inline; filename="${common[lang].calendar.fileName}"`,
      "Cache-Control": "public, max-age=0, s-maxage=300",
    },
  });
}
