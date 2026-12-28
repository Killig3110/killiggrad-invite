/* One poster layout shared by the 15 newer templates (telegram … circuit). Each passes its own colours, fonts,
   photo frame and background pattern, and its own words for the kicker and the guest label, so the poster reads
   like its card: kicker band, the guest's name, the heading, the framed portrait, three info rows and the QR code. */
import type { CSSProperties } from "react";
import type { InviteView } from "@/lib/view";
import { f } from "../fonts";
import { Photo, Qr, shots, words, type PosterProps } from "../shared";
import s from "./themed.module.css";

type FontKey = keyof typeof f;
export type PosterLook = {
  vars: { bg: string; paper: string; ink: string; soft: string; accent: string; line: string; onAccent?: string; title?: string; titleSoft?: string; kick?: string };
  head: FontKey;
  name: FontKey;
  body: FontKey;
  kicker: (en: boolean, v: InviteView) => string;
  guestLabel: (en: boolean) => string;
  deco?: "grid" | "lines" | "dots" | "stripes" | "scan" | "grain" | "stars";
  frame?: "paper" | "tilt" | "round" | "glow" | "bevel" | "socket" | "deco" | "plain";
  gray?: boolean;
  upper?: boolean;
};

export function themedPoster(k: PosterLook) {
  return function ThemedPoster({ view, qr }: PosterProps) {
    const w = words(view);
    const [main] = shots(view, 1);
    const style = {
      "--bg": k.vars.bg,
      "--paper": k.vars.paper,
      "--ink": k.vars.ink,
      "--soft": k.vars.soft,
      "--accent": k.vars.accent,
      "--line": k.vars.line,
      "--on-accent": k.vars.onAccent ?? "#fff",
      "--title": k.vars.title ?? k.vars.ink,
      "--title-soft": k.vars.titleSoft ?? k.vars.soft,
      "--kick": k.vars.kick ?? k.vars.accent,
    } as CSSProperties;
    return (
      <div className={`${s.root} ${s[k.deco ?? "plain"] ?? ""} ${f[k.body].className}`} style={style}>
        <div className={`${s.kicker} ${f[k.body].className}`}>{k.kicker(w.en, view)}</div>
        <div className={s.guest}>
          <small>{k.guestLabel(w.en)}</small>
          <b className={f[k.name].className}>{w.guest}</b>
        </div>
        <h1 className={`${s.head} ${f[k.head].className} ${k.upper ? s.upper : ""}`}>
          {w.heading}
          <span>{w.of}</span>
        </h1>
        <div className={`${s.frame} ${s["f_" + (k.frame ?? "plain")]}`}>
          <Photo shot={main} gray={k.gray} />
        </div>
        <div className={s.info}>
          <div>
            <small>{w.labels.date}</small>
            <b>
              {w.weekday}, {w.date}
            </b>
          </div>
          <div>
            <small>{w.labels.time}</small>
            <b>{w.timeLong}</b>
          </div>
          <div>
            <small>{w.labels.place}</small>
            <b>{w.venue}</b>
            <span>{w.address}</span>
          </div>
        </div>
        <div className={s.qr}>
          <Qr qr={qr} size={112} label={w.scan} labelClass={s.scan} />
        </div>
      </div>
    );
  };
}
