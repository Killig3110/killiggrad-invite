/* The 1080×1920 (9:16) invitation image: one shared layout (guest, graduate, date, venue, QR code), dressed in each
   template's colours, fonts and a small decoration, so it looks like the card the QR code opens.
   satori rules: every element with more than one child needs display:flex; no dotted borders. */
import type { ReactElement } from "react";

export type StoryCtx = {
  lang: "vi" | "en";
  heading: string; // "LỄ TỐT NGHIỆP"
  dear: string; // "Thân gửi"
  name: string; // "Anh Tuấn"
  line: string; // "Thanh Duy mời anh đến chung vui"
  host: string; // "Thanh Duy"
  initials: string;
  school: string;
  date: { weekday: string; day: string; month: string; year: string; time: string; daypart: string };
  venue: string;
  address: string;
  photo: string | null;
  qr: string; // data URL of the QR code (level H, so the logo drawn over its middle doesn't stop it scanning)
  logo: string | null;
  scan: string; // "Quét mã để mở thiệp"
};

export const W = 1080;
export const H = 1920;

const F = { hand: "Dancing", disp: "Fraunces", sans: "Inter", mono: "Mono", round: "Baloo" };
const row = { display: "flex" } as const;
const col = { display: "flex", flexDirection: "column" } as const;

type Theme = {
  bg: string; // CSS background of the whole image
  ink: string;
  soft: string;
  accent: string;
  head: string; // font of the heading and the date
  nameFont: string;
  nameColor?: string;
  glow?: string; // text-shadow for the name and date (neon)
  panel?: Record<string, unknown>; // style of the inner card, if the template has one
  photo: Record<string, unknown>; // frame around the portrait
  qrBox?: Record<string, unknown>;
  deco?: (c: StoryCtx) => ReactElement | null; // drawn behind everything
  upper?: boolean; // heading in capitals with wide spacing
};

const holes = (y: number, color: string) => (
  <div style={{ ...row, position: "absolute", left: 0, top: y, width: W, height: 44, justifyContent: "space-around", padding: "0 20px" }}>
    {Array.from({ length: 14 }, (_, i) => (
      <div key={i} style={{ ...row, width: 40, height: 28, marginTop: 8, borderRadius: 6, background: color }} />
    ))}
  </div>
);

const corner = (pos: Record<string, number>, color: string) => {
  const b = `8px solid ${color}`;
  const st: Record<string, unknown> = { ...row, position: "absolute", width: 110, height: 110, ...pos };
  if ("top" in pos) st.borderTop = b;
  else st.borderBottom = b;
  if ("left" in pos) st.borderLeft = b;
  else st.borderRight = b;
  return <div style={st} />;
};

const themes: Record<string, Theme> = {
  film: {
    bg: "#2b221c",
    ink: "#2a211b",
    soft: "#5a4330",
    accent: "#a8402c",
    head: F.disp,
    nameFont: F.hand,
    upper: true,
    panel: { background: "#c4a172", borderRadius: 14, boxShadow: "0 30px 60px rgba(0,0,0,.5)" },
    photo: { background: "#fbf6ea", padding: "16px 16px 56px", transform: "rotate(-3deg)", boxShadow: "0 14px 30px rgba(0,0,0,.3)" },
    deco: () => (
      <div style={{ ...row, position: "absolute", left: 0, top: 0, width: W, height: H }}>
        {holes(14, "#1a1410")}
        {holes(H - 58, "#1a1410")}
      </div>
    ),
  },
  diary: {
    bg: "#fbfaf5",
    ink: "#1d2b55",
    soft: "#4a5578",
    accent: "#2f5bd3",
    head: F.round,
    nameFont: F.hand,
    nameColor: "#2f5bd3",
    photo: { background: "#fff", padding: "16px 16px 60px", transform: "rotate(3deg)", boxShadow: "0 10px 30px rgba(0,0,0,.15)" },
    qrBox: { transform: "rotate(-2deg)" },
    deco: () => (
      <div
        style={{
          ...row,
          position: "absolute",
          left: 0, top: 0, width: W, height: H,
          backgroundImage: "repeating-linear-gradient(180deg, transparent 0px, transparent 58px, #c9d6f2 58px, #c9d6f2 61px)",
        }}
      >
        <div style={{ ...row, position: "absolute", left: 96, top: 0, bottom: 0, width: 4, background: "#f0a3a3" }} />
        <div style={{ ...row, position: "absolute", right: -20, top: 40, width: 200, height: 56, background: "rgba(255,226,122,.85)", transform: "rotate(12deg)" }} />
      </div>
    ),
  },
  mixtape: {
    bg: "#f4ead5",
    ink: "#2a1e14",
    soft: "#6b5640",
    accent: "#e8692c",
    head: F.round,
    nameFont: F.hand,
    upper: true,
    photo: { border: "10px solid #2a1e14", borderRadius: 18 },
    deco: () => (
      <div style={{ ...col, position: "absolute", left: 0, right: 0, top: 0 }}>
        <div style={{ ...row, height: 34, background: "#e8692c" }} />
        <div style={{ ...row, height: 34, background: "#e8b13a" }} />
        <div style={{ ...row, height: 34, background: "#1f6f6b" }} />
      </div>
    ),
  },
  terminal: {
    bg: "#11161d",
    ink: "#e6edf3",
    soft: "#8b98a5",
    accent: "#5af78e",
    head: F.mono,
    nameFont: F.mono,
    nameColor: "#5af78e",
    panel: { background: "#161c25", border: "2px solid #2b3542", borderRadius: 18, paddingTop: 90 },
    photo: { border: "4px solid #57c7ff", borderRadius: 12 },
    deco: () => (
      <div style={{ ...row, position: "absolute", left: 60, right: 60, top: 60, height: 70, alignItems: "center", gap: 16, padding: "0 30px", borderBottom: "2px solid #2b3542" }}>
        <div style={{ ...row, width: 24, height: 24, borderRadius: 12, background: "#ff5f56" }} />
        <div style={{ ...row, width: 24, height: 24, borderRadius: 12, background: "#ffbd2e" }} />
        <div style={{ ...row, width: 24, height: 24, borderRadius: 12, background: "#27c93f" }} />
        <div style={{ ...row, marginLeft: 20, fontFamily: F.mono, fontSize: 26, color: "#8b98a5" }}>~/graduation $ ./invite</div>
      </div>
    ),
  },
  boarding: {
    bg: "linear-gradient(180deg, #9fcdeb 0%, #cfe7f6 100%)",
    ink: "#14284b",
    soft: "#4a5d7d",
    accent: "#e2533a",
    head: F.sans,
    nameFont: F.disp,
    upper: true,
    panel: { background: "#fffdf8", borderRadius: 30, boxShadow: "0 20px 50px rgba(20,40,75,.25)" },
    photo: { borderRadius: 999, border: "8px solid #14284b" },
    qrBox: { borderTop: "4px dashed #9fb3cc", paddingTop: 30, background: "transparent" },
  },
  schoolyard: {
    bg: "linear-gradient(180deg, #5fc3ff 0%, #bfe8ff 62%, #fff4c9 100%)",
    ink: "#13355c",
    soft: "#2f5a83",
    accent: "#ef4a2b",
    head: F.round,
    nameFont: F.hand,
    nameColor: "#ef4a2b",
    photo: { background: "#fff", padding: 14, borderRadius: 20, transform: "rotate(-2deg)", boxShadow: "0 14px 30px rgba(0,0,0,.18)" },
    deco: () => (
      <div style={{ ...row, position: "absolute", left: 0, top: 0, width: W, height: H }}>
        <div style={{ ...row, position: "absolute", right: -110, top: -110, width: 280, height: 280, borderRadius: 140, background: "#ffc531", boxShadow: "0 0 90px #ffd96b" }} />
        <div style={{ ...row, position: "absolute", left: -60, bottom: -60, width: 260, height: 260, borderRadius: 130, background: "#ef4a2b", opacity: 0.85 }} />
      </div>
    ),
  },
  timetable: {
    bg: "#ddd5ff",
    ink: "#1f2a5a",
    soft: "#4b558a",
    accent: "#e63946",
    head: F.round,
    nameFont: F.hand,
    nameColor: "#3a6ff7",
    panel: { background: "#fffef6", borderRadius: 26, border: "6px solid #3a6ff7" },
    photo: { borderRadius: 20, border: "6px solid #fff1a8" },
  },
  cute: {
    bg: "linear-gradient(180deg, #ffd6e3 0%, #fff0f5 70%, #e6fff4 100%)",
    ink: "#6b2c48",
    soft: "#9a5a75",
    accent: "#ff7aa8",
    head: F.round,
    nameFont: F.round,
    photo: { borderRadius: 999, border: "12px solid #ffe17a" },
    qrBox: { borderRadius: 40, border: "6px solid #a8e6cf" },
    deco: () => (
      <div style={{ ...row, position: "absolute", left: 0, top: 0, width: W, height: H }}>
        {[
          [-20, 560, 90, "#ffe17a"],
          [990, 760, 70, "#a8e6cf"],
          [-10, 1380, 60, "#a8e6cf"],
          [980, 1560, 96, "#ffe17a"],
        ].map(([x, y, d, c], i) => (
          <div key={i} style={{ ...row, position: "absolute", left: x as number, top: y as number, width: d as number, height: d as number, borderRadius: 999, background: c as string }} />
        ))}
      </div>
    ),
  },
  trailer: {
    bg: "#0b0b0b",
    ink: "#f2efe6",
    soft: "#a5a29a",
    accent: "#e9c46a",
    head: F.disp,
    nameFont: F.disp,
    nameColor: "#e9c46a",
    upper: true,
    photo: { filter: "grayscale(1)", border: "4px solid #e9c46a" },
    deco: () => (
      <div style={{ ...row, position: "absolute", left: 0, top: 0, width: W, height: H }}>
        <div style={{ ...row, position: "absolute", left: 0, right: 0, top: 0, height: 60, background: "#000" }} />
        <div style={{ ...row, position: "absolute", left: 0, right: 0, bottom: 0, height: 60, background: "#000" }} />
      </div>
    ),
  },
  viewfinder: {
    bg: "#0c0c0c",
    ink: "#f4f4f4",
    soft: "#a9a9a9",
    accent: "#b6ff3b",
    head: F.mono,
    nameFont: F.disp,
    photo: { border: "3px solid #b6ff3b" },
    deco: () => (
      <div style={{ ...row, position: "absolute", left: 0, top: 0, width: W, height: H }}>
        {corner({ top: 50, left: 50 }, "#f4f4f4")}
        {corner({ top: 50, right: 50 }, "#f4f4f4")}
        {corner({ bottom: 50, left: 50 }, "#f4f4f4")}
        {corner({ bottom: 50, right: 50 }, "#f4f4f4")}
        <div style={{ ...row, position: "absolute", top: 72, left: 130, alignItems: "center", gap: 14, fontFamily: F.mono, fontSize: 30, color: "#ff3b30" }}>
          <div style={{ ...row, width: 26, height: 26, borderRadius: 13, background: "#ff3b30" }} />
          REC
        </div>
        <div style={{ ...row, position: "absolute", bottom: 72, left: 130, fontFamily: F.mono, fontSize: 28, color: "#a9a9a9" }}>f/1.8 · 1/250</div>
      </div>
    ),
  },
  neon: {
    bg: "radial-gradient(circle at 50% 30%, #2a0f4a 0%, #0d0820 70%)",
    ink: "#f6eaff",
    soft: "#b9a6d6",
    accent: "#38f2ff",
    head: F.round,
    nameFont: F.hand,
    nameColor: "#ff4fb8",
    glow: "0 0 18px #ff4fb8, 0 0 40px #ff4fb8",
    photo: { borderRadius: 24, border: "6px solid #38f2ff", boxShadow: "0 0 30px #38f2ff, 0 0 60px #38f2ff" },
    qrBox: { boxShadow: "0 0 30px #ff4fb8" },
  },
};

/** Script fonts are narrow; the others get smaller so a usual name stays on one line */
const nameSize = (n: string, font: string) => Math.round((n.length > 22 ? 84 : n.length > 15 ? 104 : 130) * (font === F.hand ? 1 : 0.78));

export function storyImage(c: StoryCtx, template: string): ReactElement {
  const t = themes[template] ?? themes.film;
  const inPanel = !!t.panel;
  const pad = inPanel ? 60 : 0;
  const photoW = 340;
  const photoH = 400;
  const radius = t.photo.borderRadius ? { borderRadius: t.photo.borderRadius as number } : {};
  const portrait = c.photo ? (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img src={c.photo} width={photoW} height={photoH} style={{ objectFit: "cover", objectPosition: "50% 25%", ...radius }} />
  ) : (
    <div style={{ ...row, width: photoW, height: photoH, alignItems: "center", justifyContent: "center", background: t.accent, color: "#fff", fontFamily: F.disp, fontSize: 140, ...radius }}>
      {c.initials}
    </div>
  );
  return (
    <div style={{ ...col, width: W, height: H, background: t.bg, fontFamily: F.sans, position: "relative", alignItems: "center" }}>
      {t.deco?.(c)}
      <div
        style={{
          ...col,
          position: "absolute",
          left: 60,
          right: 60,
          top: 90 + (template === "terminal" ? -30 : 0),
          bottom: 90,
          alignItems: "center",
          justifyContent: "space-between",
          padding: inPanel ? `${pad}px ${pad}px 50px` : "20px 30px",
          ...(t.panel ?? {}),
        }}
      >
        <div style={{ ...col, alignItems: "center" }}>
          <div style={{ ...row, fontFamily: t.head, fontSize: 40, color: t.accent, letterSpacing: t.upper ? 8 : 2 }}>{c.heading}</div>
          <div style={{ ...row, fontSize: 26, color: t.soft, marginTop: 8, maxWidth: 820, textAlign: "center", justifyContent: "center" }}>{c.school}</div>
        </div>
        <div style={{ ...row, ...t.photo }}>{portrait}</div>
        <div style={{ ...col, alignItems: "center", width: "100%" }}>
          <div style={{ ...row, fontSize: 36, color: t.soft }}>{c.dear}</div>
          <div
            style={{
              ...row,
              fontFamily: t.nameFont,
              fontSize: nameSize(c.name, t.nameFont),
              color: t.nameColor ?? t.ink,
              lineHeight: 1.15,
              textAlign: "center",
              ...(t.glow ? { textShadow: t.glow } : {}),
            }}
          >
            {c.name}
          </div>
          <div style={{ ...row, fontSize: 32, color: t.ink, marginTop: 10, textAlign: "center" }}>{c.line}</div>
        </div>
        <div style={{ ...col, alignItems: "center" }}>
          <div style={{ ...row, fontFamily: t.head, fontSize: 84, color: t.ink, letterSpacing: 2, ...(t.glow ? { textShadow: "0 0 16px #38f2ff" } : {}) }}>
            {`${c.date.day}.${c.date.month}.${c.date.year}`}
          </div>
          <div style={{ ...row, fontSize: 34, color: t.accent, marginTop: 4 }}>{`${c.date.time} ${c.date.daypart} · ${c.date.weekday}`}</div>
          <div style={{ ...row, fontSize: 32, color: t.ink, marginTop: 22, textAlign: "center" }}>{c.venue}</div>
          <div style={{ ...row, fontSize: 26, color: t.soft, marginTop: 6, textAlign: "center" }}>{c.address}</div>
        </div>
        <div style={{ ...col, alignItems: "center", background: "#fff", padding: 20, borderRadius: 24, ...(t.qrBox ?? {}) }}>
          <div style={{ ...row, background: "#fff", padding: 6, borderRadius: 14, position: "relative", alignItems: "center", justifyContent: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={c.qr} width={300} height={300} />
            {c.logo && (
              <div style={{ ...row, position: "absolute", left: 120, top: 120, width: 72, height: 72, padding: 6, background: "#fff", borderRadius: 16 }}>
                {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                <img src={c.logo} width={60} height={60} style={{ borderRadius: 12 }} />
              </div>
            )}
          </div>
          <div style={{ ...row, fontSize: 26, color: t.qrBox?.background === "transparent" ? t.soft : "#3a3029", marginTop: 10 }}>{c.scan}</div>
        </div>
      </div>
    </div>
  );
}
