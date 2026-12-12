/* .ics calendar file for iPhone/iPad Calendar, Outlook and other calendar apps.
   On iPhone, Safari shows "Add to Calendar" for this link; desktops and Android download the file and open it. */
import { getInvite } from "@/lib/content";
import { inviteOwner, invitePath } from "@/lib/invite-owner";
import { buildIcs, calendarEvent } from "@/lib/calendar";
import { siteUrl } from "@/lib/site";
import { common, pickLang } from "@/lib/i18n";
import { localizeInvite } from "@/lib/view";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const lang = pickLang(sp.get("lang"));
  const owner = await inviteOwner(sp.get("o"));
  if (!owner) return new Response("Not found", { status: 404 });
  const invite = localizeInvite(await getInvite(owner), lang);
  const body = buildIcs(calendarEvent(invite, lang), { url: siteUrl.origin + invitePath(owner), lang });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // inline: Safari on iPhone opens the "Add to Calendar" sheet instead of saving to Files
      "Content-Disposition": `inline; filename="${common[lang].calendar.fileName}"`,
      "Cache-Control": "public, max-age=0, s-maxage=300",
    },
  });
}
