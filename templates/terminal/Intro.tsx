"use client";

/* Terminal opening: a login screen types itself out (ssh into the graduation server as the guest).
   Pressing Enter runs ./open_invite.sh and the screen collapses like an old CRT turning off. */
import { IntroShell, useIntro } from "../shared/Intro";
import type { InviteView } from "@/lib/view";
import { tr } from "@/lib/i18n";
import s from "./intro.module.css";

const text = {
  vi: {
    conn: "Đang kết nối tới máy chủ tốt nghiệp…",
    ok: "Xác thực thành công. Chào mừng",
    hint: "[ Nhấn Enter hoặc chạm để mở thiệp ]",
    aria: "Mở thiệp",
  },
  en: {
    conn: "Connecting to the graduation server…",
    ok: "Authenticated. Welcome",
    hint: "[ Press Enter or tap to open ]",
    aria: "Open the invitation",
  },
};
const MS = 1500;

const slug = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "guest";

export default function TerminalIntro({ view }: { view: InviteView }) {
  const t = tr(text, view.lang);
  const { phase, open } = useIntro("terminal:" + view.guest.raw, MS);
  const user = slug(view.guest.raw);
  const host = slug(view.graduate.shortName) + "-grad";
  return (
    <IntroShell
      phase={phase}
      open={open}
      openMs={MS}
      label={t.aria}
      className={s.intro}
    >
      <div className={s.screen}>
        <p className={s.l1}>
          <span className={s.g}>~ $</span> ssh {user}@{host}
        </p>
        <p className={s.l2}>{t.conn}</p>
        <p className={s.l3}>
          <span className={s.g}>✔</span> {t.ok}, <b>{view.guest.raw}</b>.
        </p>
        <p className={s.l4}>
          <span className={s.g}>
            {user}@{host}:~$
          </span>{" "}
          <span className={s.cmd}>./open_invite.sh</span>
          <i className={s.cur} />
        </p>
        <p className={s.hint}>{t.hint}</p>
      </div>
    </IntroShell>
  );
}
