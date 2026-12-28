"use client";

/* Building blocks shared by the second set of templates (telegram ... circuit): the details list, the countdown,
   the album, the letter and the action bar. Each template passes its own CSS module, which styles the same class
   names (panel, count, album, note, sig, bar, go, h2, blank) its own way, and its own wording (kitText overrides). */
import type { ReactNode } from "react";
import type { InviteView } from "@/lib/view";
import { useCountdown } from "@/lib/hooks";
import { tr } from "@/lib/i18n";
import Pic from "./Pic";
import { CalendarIcon, ChatIcon, PinIcon } from "./icons";
import AddToCalendar from "./AddToCalendar";

type Css = Record<string, string>;

export const kitText = {
  vi: {
    details: "Thông tin buổi lễ",
    date: "Ngày",
    time: "Giờ",
    until: (t: string) => `tới khoảng ${t}`,
    place: "Địa điểm",
    who: "Tân cử nhân",
    countdown: "Đếm ngược tới ngày lễ",
    startsIn: "Còn",
    done: "Hôm nay là ngày đó, cảm ơn đã đến!",
    album: "Khoảnh khắc",
    letter: "Đôi lời",
    actions: "Hành động",
    saveDate: "Lưu lịch",
    directions: "Chỉ đường",
    portrait: (n: string) => `Ảnh tốt nghiệp của ${n}`,
    title: "Lễ tốt nghiệp",
    of: (n: string) => `của ${n}`,
    dear: "Thân mời",
  },
  en: {
    details: "Ceremony details",
    date: "Date",
    time: "Time",
    until: (t: string) => `until about ${t}`,
    place: "Place",
    who: "Graduate",
    countdown: "Countdown to the ceremony",
    startsIn: "Starts in",
    done: "Today's the day, thanks for coming!",
    album: "Moments",
    letter: "A few words",
    actions: "Actions",
    saveDate: "Save the date",
    directions: "Directions",
    portrait: (n: string) => `${n}'s graduation photo`,
    title: "Graduation",
    of: (n: string) => `of ${n}`,
    dear: "Dear",
  },
};
export type KitText = typeof kitText.vi;
type Over = Partial<Record<keyof KitText, unknown>>;

/** The kit's wording in the view's language, with a template's own words over it */
export function useKit(view: InviteView, over?: { vi?: Over; en?: Over }) {
  const base = tr(kitText, view.lang);
  const mine = (view.lang === "en" ? over?.en : over?.vi) ?? {};
  return { ...base, ...mine } as KitText;
}

export function Details({ view, t, s, title, labels }: { view: InviteView; t: KitText; s: Css; title?: ReactNode; labels?: [string, string, string, string] }) {
  const { graduate: g, date: d, event: e } = view;
  const [l1, l2, l3, l4] = labels ?? [t.date, t.time, t.place, t.who];
  return (
    <section className={s.panel} aria-label={t.details}>
      <h2 className={s.h2}>{title ?? t.details}</h2>
      <dl>
        <div>
          <dt>{l1}</dt>
          <dd>
            {d.weekday}, {d.short}
          </dd>
        </div>
        <div>
          <dt>{l2}</dt>
          <dd>
            {d.time} {d.daypart}
            <small>{t.until(d.endTime)}</small>
          </dd>
        </div>
        <div>
          <dt>{l3}</dt>
          <dd>
            {e.venue}
            <small>{e.address}</small>
          </dd>
        </div>
        <div>
          <dt>{l4}</dt>
          <dd>
            {g.name}
            <small>
              {g.degree}
              {g.school ? ` · ${g.school}` : ""}
            </small>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function Countdown({ view, t, s, title, render }: { view: InviteView; t: KitText; s: Css; title?: ReactNode; render?: (units: [string, string][]) => ReactNode }) {
  const { units, done } = useCountdown(view.date.iso, view.lang);
  return (
    <section className={s.count} aria-label={t.countdown}>
      <h2 className={s.h2}>{done ? t.done : (title ?? t.startsIn)}</h2>
      {!done &&
        (render ? (
          render(units)
        ) : (
          <div>
            {units.map(([v, l]) => (
              <span key={l}>
                <b>{v}</b>
                <small>{l}</small>
              </span>
            ))}
          </div>
        ))}
    </section>
  );
}

export function Album({ view, t, s, n, title, label }: { view: InviteView; t: KitText; s: Css; n: number; title?: ReactNode; label?: (i: number) => ReactNode }) {
  const shots = view.photos.gallery.slice(0, n);
  if (!shots.length) return null;
  return (
    <section className={s.album}>
      <h2 className={s.h2}>{title ?? t.album}</h2>
      <div>
        {shots.map((sh, i) => (
          <figure key={i}>
            <Pic shot={sh} sizes="(max-width: 560px) 46vw, 260px" blankClass={s.blank} lang={view.lang} />
            <figcaption>
              {label ? <b>{label(i)}</b> : null}
              {sh.caption}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function Letter({ view, t, s, title }: { view: InviteView; t: KitText; s: Css; title?: ReactNode }) {
  return (
    <section className={s.note}>
      <h2 className={s.h2}>{title ?? t.letter}</h2>
      <p>{view.letter}</p>
      <p className={s.sig}>{view.graduate.shortName}</p>
    </section>
  );
}

export function Bar({ view, t, s }: { view: InviteView; t: KitText; s: Css }) {
  const { links } = view;
  return (
    <nav className={s.bar} aria-label={t.actions}>
      <div>
        <AddToCalendar links={links} lang={view.lang}>
          <CalendarIcon />
          {t.saveDate}
        </AddToCalendar>
        <a href={links.map} target="_blank" rel="noopener noreferrer">
          <PinIcon />
          {t.directions}
        </a>
        {links.contact && (
          <a className={s.go} href={links.contact} target="_blank" rel="noopener noreferrer">
            <ChatIcon />
            {links.contactLabel}
          </a>
        )}
      </div>
    </nav>
  );
}

/** Main photo of a template (portrait), with the template's caption */
export function Portrait({ view, t, className, blankClass, sizes = "(max-width: 560px) 92vw, 520px" }: { view: InviteView; t: KitText; className?: string; blankClass?: string; sizes?: string }) {
  return <Pic shot={{ ...view.photos.portrait, caption: t.portrait(view.graduate.name) }} sizes={sizes} priority className={className} blankClass={blankClass} lang={view.lang} />;
}
