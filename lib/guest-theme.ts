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
  telegram: light("#f6edd6", "#2b2620", "#b3261e", "#2b2620"),
  album: { paper: "#252220", ink: "#f2efe8", accent: "#d9b76a", onAccent: "#2b1712", dock: "rgba(43,23,18,.92)", dockInk: "#d9b76a" },
  vinyl: light("#fff8ea", "#2a1d17", "#d9622b", "#1f5c5a"),
  typewriter: light("#fbf8f0", "#232323", "#b22d2d", "#3d4448"),
  library: light("#fffaf0", "#2a241c", "#2f4a3a", "#2f4a3a"),
  ticket: { paper: "#1d0c0f", ink: "#fff3dc", accent: "#c8102e", onAccent: "#fff", dock: "rgba(20,8,10,.92)", dockInk: "#c8102e" },
  clapper: { paper: "#1b1b1b", ink: "#f4f4f0", accent: "#ffcc00", onAccent: "#111", dock: "rgba(10,10,10,.92)", dockInk: "#ffcc00" },
  silent: { paper: "#14110c", ink: "#efe3c8", accent: "#c9a45c", onAccent: "#111", dock: "rgba(10,8,6,.92)", dockInk: "#c9a45c" },
  drivein: { paper: "#151b3d", ink: "#f6f1ff", accent: "#ff5d8f", onAccent: "#fff", dock: "rgba(5,8,26,.92)", dockInk: "#ff5d8f" },
  storyboard: light("#fbfaf6", "#2b2b2b", "#2c6bd6", "#2b2b2b"),
  ide: { paper: "#1e1f26", ink: "#d8dae5", accent: "#5b8cff", onAccent: "#fff", dock: "rgba(16,17,22,.92)", dockInk: "#5b8cff" },
  pixel: { paper: "#0f0a26", ink: "#f8f4ff", accent: "#ffd23f", onAccent: "#0b0720", dock: "rgba(11,7,32,.92)", dockInk: "#ffd23f" },
  blueprint: { paper: "#123a6e", ink: "#f3f8ff", accent: "#ffd84d", onAccent: "#0d2a52", dock: "rgba(13,42,82,.92)", dockInk: "#ffd84d" },
  retroos: light("#d4d0c8", "#111", "#5a2a6e", "#5a2a6e"),
  circuit: { paper: "#0b3f27", ink: "#f2f5ef", accent: "#d9a441", onAccent: "#1c1c1c", dock: "rgba(8,42,26,.92)", dockInk: "#d9a441" },
  waxseal: light("#fbf5e8", "#2d2420", "#9e1f2a", "#2e1f2a"),
  stamps: light("#f1ece0", "#1f2a37", "#c0392b", "#1f4e8c"),
  darkroom: { paper: "#1b1b1d", ink: "#ffd9d4", accent: "#e0322b", onAccent: "#fff", dock: "rgba(10,3,3,.92)", dockInk: "#ff4a3d" },
  award: { paper: "#17131c", ink: "#f6efe0", accent: "#d8b25a", onAccent: "#1a1206", dock: "rgba(6,5,8,.92)", dockInk: "#d8b25a" },
  chat: light("#ffffff", "#1d2033", "#6a4cf0", "#6a4cf0"),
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
