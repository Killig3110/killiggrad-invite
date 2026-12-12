/* Colours of the guest buttons and sheets (Reply, ceremony day, wishes) for each template, so they look like part
   of the card instead of a generic overlay. Used as CSS variables on the wrapper around them (app/GuestLayer.tsx). */
export type GuestTheme = {
  paper: string; // sheet background
  ink: string; // sheet text
  accent: string; // main buttons, highlights
  onAccent: string; // text on the accent
  dock: string; // floating buttons
  dockInk: string;
  font?: string; // font of the sheets, when the template's look calls for one
};

const light = (paper: string, ink: string, accent: string, dock = ink, onAccent = "#fff"): GuestTheme => ({ paper, ink, accent, onAccent, dock, dockInk: "#fff" });

export const GUEST_THEMES: Record<string, GuestTheme> = {
  film: light("#fffaf0", "#2a211b", "#a8402c", "rgba(24,20,18,.9)"),
  diary: light("#fbfaf5", "#1f2a44", "#2f5bd3", "#2f5bd3"),
  mixtape: light("#fff4e6", "#2b1d14", "#e8692c", "#1f6f6b"),
  terminal: { paper: "#0f141b", ink: "#d6e2ee", accent: "#5af78e", onAccent: "#0b0f14", dock: "rgba(11,15,20,.92)", dockInk: "#5af78e", font: "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" },
  boarding: light("#fffdf8", "#14284b", "#14284b", "#14284b"),
  schoolyard: light("#fff7e0", "#3a2a12", "#ef4a2b", "#ef4a2b"),
  timetable: light("#fbfaff", "#1d2148", "#3a6ff7", "#3a6ff7"),
  cute: light("#fff5f8", "#5a3a48", "#ff6f9c", "#ff6f9c"),
  trailer: { paper: "#141414", ink: "#f1f1f1", accent: "#e9c46a", onAccent: "#111", dock: "rgba(0,0,0,.9)", dockInk: "#e9c46a" },
  viewfinder: { paper: "#121212", ink: "#eeeeee", accent: "#ff3b30", onAccent: "#fff", dock: "rgba(0,0,0,.9)", dockInk: "#b6ff3b" },
  neon: { paper: "#140c2a", ink: "#f4eaff", accent: "#ff4fb8", onAccent: "#fff", dock: "rgba(13,8,32,.92)", dockInk: "#38f2ff" },
};

export const guestTheme = (template: string) => GUEST_THEMES[template] ?? GUEST_THEMES.film;

/** The theme as CSS custom properties for a style attribute */
export function themeVars(t: GuestTheme): Record<string, string> {
  return {
    "--kg-paper": t.paper,
    "--kg-ink": t.ink,
    "--kg-accent": t.accent,
    "--kg-on-accent": t.onAccent,
    "--kg-dock": t.dock,
    "--kg-dock-ink": t.dockInk,
    "--kg-font": t.font ?? "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif",
  };
}
