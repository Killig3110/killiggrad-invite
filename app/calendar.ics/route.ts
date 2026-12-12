/* .ics calendar file for iPhone/iPad Calendar, Outlook and other calendar apps.
   On iPhone, Safari shows "Add to Calendar" for this link; desktops and Android download the file and open it. */
import { getInvite } from "@/lib/content";
import { buildIcs, calendarEvent } from "@/lib/calendar";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const invite = await getInvite();
  const body = buildIcs(calendarEvent(invite), { url: siteUrl.origin });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // inline: Safari on iPhone opens the "Add to Calendar" sheet instead of saving to Files
      "Content-Disposition": 'inline; filename="le-tot-nghiep.ics"',
      "Cache-Control": "public, max-age=0, s-maxage=300",
    },
  });
}
