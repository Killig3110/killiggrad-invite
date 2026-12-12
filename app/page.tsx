import type { Metadata } from "next";
import { invite, capitalize, initials } from "@/lib/invite";
import { guestFromParams, guestLabel, guestCall, encodeGuest } from "@/lib/guest";
import Invitation from "./Invitation";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const guest = guestFromParams(await searchParams);
  const g = invite.graduate;
  const label = guestLabel(guest);
  const title = label ? `Thiệp mời ${label} · Tốt nghiệp ${g.shortName} 🎓` : `Thiệp mời tốt nghiệp · ${g.shortName} 🎓`;
  const description = label
    ? `${capitalize(label)} ơi, ${g.shortName} mời ${guestCall(guest, invite.fallbackGuest)} đến chung vui ngày tốt nghiệp. Mở thiệp nhé!`
    : `${g.shortName} mời bạn đến chung vui ngày tốt nghiệp. Mở thiệp nhé!`;
  const image = guest ? `/og?to=${encodeGuest(guest.prefix, guest.name)}` : "/og";
  return {
    title,
    description,
    openGraph: { type: "website", title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

const TZ = "Asia/Ho_Chi_Minh";

export default async function Page({ searchParams }: Props) {
  const guest = guestFromParams(await searchParams);
  const { graduate: g, event: e } = invite;
  const start = new Date(e.start);
  const end = new Date(start.getTime() + e.durationMinutes * 60000);
  const part = (o: Intl.DateTimeFormatOptions) => start.toLocaleDateString("vi-VN", { timeZone: TZ, ...o });
  const weekday = capitalize(part({ weekday: "long" }));
  const dayNum = part({ day: "2-digit" });
  const monthYear = `Tháng ${part({ month: "numeric" })} · ${part({ year: "numeric" })}`;
  const time = start.toLocaleTimeString("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  const gcal = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const calendarUrl =
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: `${e.title} của ${g.shortName} 🎓`,
      dates: `${gcal(start)}/${gcal(end)}`,
      location: `${e.venue}, ${e.address}`,
      details: `${g.degree} · ${g.school}`,
    });
  const mapUrl = e.mapUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${e.venue}, ${e.address}`);

  return (
    <Invitation
      guestLabel={capitalize(guestLabel(guest) || invite.fallbackGuest)}
      message={invite.message.replaceAll("{guest}", guestCall(guest, invite.fallbackGuest))}
      initials={initials(g.name)}
      graduate={g}
      date={{ weekday, day: dayNum, monthYear, time }}
      photos={invite.photos}
      venue={e.venue}
      address={e.address}
      startIso={e.start}
      calendarUrl={calendarUrl}
      mapUrl={mapUrl}
      contactUrl={invite.contactUrl}
      contactLabel={invite.contactLabel}
    />
  );
}
