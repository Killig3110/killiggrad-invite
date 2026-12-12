"use client";

/* "Add to calendar" button shared by every template.
   Tapping it opens a picker: Google Calendar (Android, desktop), iPhone/iPad Calendar and Outlook/other calendars (.ics file).
   The button is an <a> already pointing at Google Calendar, so it picks up each template's ".bar a" styles,
   and it still opens Google Calendar before JavaScript has run.

   In a new template:
     <AddToCalendar links={view.links}>Save the date</AddToCalendar>
   (className / children per template, e.g. add a <CalendarIcon />) */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { InviteView } from "@/lib/view";
import s from "./calendar.module.css";

type Device = "ios" | "android" | "other";
type Props = { links: Pick<InviteView["links"], "calendar" | "ics">; className?: string; children: ReactNode };

function detect(): { device: Device; inApp: boolean } {
  const ua = navigator.userAgent;
  // Newer iPads report "Macintosh" but have a touch screen
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const device: Device = ios ? "ios" : /Android/i.test(ua) ? "android" : "other";
  // In-app browsers of Zalo, Messenger, Facebook, Instagram, Line, TikTok
  const inApp = /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|musical_ly|Bytedance/i.test(ua);
  return { device, inApp };
}

const svg = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const ICONS = {
  google: "G",
  apple: svg(
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>,
  ),
  ics: svg(
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M12 11v6M9.5 14.5 12 17l2.5-2.5" />
    </>,
  ),
};

export default function AddToCalendar({ links, className, children }: Props) {
  const [open, setOpen] = useState(false);
  const [env, setEnv] = useState<{ device: Device; inApp: boolean } | null>(null);
  const first = useRef<HTMLAnchorElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);

  useEffect(() => setEnv(detect()), []);

  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  const device = env?.device ?? "other";
  const options = [
    {
      id: "google" as const,
      title: "Google Calendar",
      sub: "Điện thoại Android, máy tính",
      href: links.calendar,
      newTab: true,
      suggest: device === "android" || device === "other",
    },
    {
      id: "apple" as const,
      title: "Lịch iPhone / iPad",
      sub: "Ứng dụng Lịch của Apple",
      href: links.ics,
      newTab: false, // open straight in Safari so the "Add to Calendar" sheet shows
      suggest: device === "ios",
    },
    {
      id: "ics" as const,
      title: "Outlook, lịch khác",
      sub: "Tải file .ics rồi mở bằng ứng dụng lịch",
      href: links.ics,
      newTab: false,
      download: "le-tot-nghiep.ics",
      suggest: false,
    },
  ];
  // Put the option that fits the guest's device first
  options.sort((a, b) => Number(b.suggest) - Number(a.suggest));

  return (
    <>
      <a
        ref={trigger}
        className={className}
        href={links.calendar}
        target="_blank"
        rel="noopener noreferrer"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </a>
      {open &&
        createPortal(
          <>
            <div className={s.scrim} onClick={close} />
            <div className={s.sheet} role="dialog" aria-modal="true" aria-labelledby="cal-h">
              <div className={s.head}>
                <h2 id="cal-h">Thêm vào lịch của bạn</h2>
                <button type="button" className={s.x} onClick={close} aria-label="Đóng">
                  ×
                </button>
              </div>
              <ul className={s.list}>
                {options.map((o, i) => (
                  <li key={o.id}>
                    <a
                      ref={i === 0 ? first : undefined}
                      href={o.href}
                      data-cal={o.id}
                      {...(o.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      {...(o.download ? { download: o.download } : {})}
                      onClick={() => setOpen(false)}
                    >
                      <span className={s.ic} aria-hidden="true">
                        {ICONS[o.id]}
                      </span>
                      <span>
                        <b>{o.title}</b>
                        <small>{o.sub}</small>
                      </span>
                      {o.suggest && env && <em>Hợp với máy bạn</em>}
                    </a>
                  </li>
                ))}
              </ul>
              {env?.inApp && (
                <p className={s.note}>
                  Đang mở trong Zalo hay Messenger? Nếu bấm không thêm được, chọn nút ⋯ ở góc rồi “Mở bằng trình duyệt” (Safari, Chrome) và thử lại.
                </p>
              )}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
