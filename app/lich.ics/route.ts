/* File lịch .ics cho Lịch iPhone/iPad, Outlook và các ứng dụng lịch khác.
   iPhone mở link này bằng Safari sẽ hiện "Thêm vào lịch"; máy tính và Android tải file về rồi mở. */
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
      // inline: Safari trên iPhone mở thẳng bảng "Thêm vào lịch" thay vì lưu vào Tệp
      "Content-Disposition": 'inline; filename="le-tot-nghiep.ics"',
      "Cache-Control": "public, max-age=0, s-maxage=300",
    },
  });
}
