/* One 1200×630 preview design per template, so the link preview in Zalo/Messenger looks like the card it opens.
   satori rules: every element with more than one child needs display:flex; no dotted borders. */
import type { ReactElement } from "react";

export type OgCtx = {
  lang: "vi" | "en";
  name: string; // guest name as shown ("Anh Tuấn")
  heading: string; // "LỄ TỐT NGHIỆP"
  dear: string; // "Thân gửi"
  line: string; // "Thanh Duy mời anh đến chung vui · 08/01/2027"
  host: string; // graduate short name
  initials: string;
  date: { day: string; month: string; year: string; short: string; time: string };
  venue: string;
  photo: string | null; // portrait as a data URL or https URL, if it could be loaded
};

const F = { hand: "Dancing", disp: "Fraunces", sans: "Inter", mono: "Mono", round: "Baloo" };
const row = { display: "flex" } as const;
const col = { display: "flex", flexDirection: "column" } as const;
const fit = (name: string, big: number, small: number, at = 16) => (name.length > at ? small : big);
const L = (c: OgCtx, vi: string, en: string) => (c.lang === "en" ? en : vi);

function Photo({ c, w, h, style }: { c: OgCtx; w: number; h: number; style?: Record<string, unknown> }) {
  if (!c.photo) return null;
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img src={c.photo} width={w} height={h} style={{ objectFit: "cover", objectPosition: "50% 25%", ...style }} />;
}

const film = (c: OgCtx) => (
  <div style={{ ...row, width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#2b221c", fontFamily: F.sans }}>
    <div
      style={{
        ...col,
        width: 1040,
        height: 520,
        background: "#c4a172",
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        transform: "rotate(-1.5deg)",
        boxShadow: "0 30px 60px rgba(0,0,0,.5)",
      }}
    >
      <div
        style={{
          ...row,
          position: "absolute",
          top: 40,
          right: 50,
          width: 120,
          height: 146,
          background: "#fbf6ea",
          border: "6px dashed #c4a172",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.disp,
          fontSize: 44,
          color: "#a8402c",
          transform: "rotate(5deg)",
          overflow: "hidden",
        }}
      >
        {c.photo ? <Photo c={c} w={108} h={134} /> : c.initials}
      </div>
      <div
        style={{
          ...col,
          position: "absolute",
          top: 70,
          right: 190,
          width: 140,
          height: 140,
          borderRadius: 70,
          border: "3px solid rgba(60,40,30,.55)",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 20,
          color: "rgba(60,40,30,.65)",
          transform: "rotate(-14deg)",
        }}
      >
        <div style={row}>{`${c.date.day}.${c.date.month}`}</div>
        <div style={row}>{c.date.year}</div>
      </div>
      <div style={{ ...row, position: "absolute", top: 50, left: 60, fontFamily: F.disp, fontSize: 34, color: "#2a211b", letterSpacing: 2 }}>{c.heading}</div>
      <div style={{ ...row, fontSize: 30, color: "#5a4330", marginTop: 90 }}>{c.dear}</div>
      <div
        style={{ ...row, fontFamily: F.hand, fontSize: fit(c.name, 120, 92, 18), color: "#2a211b", lineHeight: 1.1, textAlign: "center", padding: "0 40px" }}
      >
        {c.name}
      </div>
      <div style={{ ...row, fontSize: 28, color: "#3d2c20", marginTop: 18 }}>{c.line}</div>
    </div>
  </div>
);

const diary = (c: OgCtx) => (
  <div
    style={{
      ...row,
      width: "100%",
      height: "100%",
      background: "#fbfaf5",
      backgroundImage: "repeating-linear-gradient(180deg, transparent 0px, transparent 43px, #c9d6f2 43px, #c9d6f2 45px)",
      fontFamily: F.sans,
      padding: "60px 70px",
      alignItems: "center",
      gap: 50,
    }}
  >
    <div style={{ ...row, position: "absolute", left: 120, top: 0, bottom: 0, width: 3, background: "#f0a3a3" }} />
    <div style={{ ...col, flex: 1, paddingLeft: 70 }}>
      <div
        style={{
          ...row,
          alignSelf: "flex-start",
          background: "#2f5bd3",
          color: "#fff",
          fontFamily: F.round,
          fontSize: 34,
          padding: "4px 22px",
          transform: "rotate(-3deg)",
        }}
      >
        {L(c, "Thư mời", "Invitation")}
      </div>
      <div style={{ ...row, fontFamily: F.round, fontSize: 64, color: "#1d2b55", marginTop: 18, lineHeight: 1 }}>{c.heading}</div>
      <div style={{ ...row, fontSize: 30, color: "#4a5578", marginTop: 26 }}>{c.dear}</div>
      <div style={{ ...row, fontFamily: F.hand, fontSize: fit(c.name, 104, 80), color: "#2f5bd3", lineHeight: 1.1 }}>{c.name}</div>
      <div style={{ ...row, fontSize: 26, color: "#4a5578", marginTop: 14 }}>{c.line}</div>
    </div>
    <div style={{ ...col, alignItems: "center" }}>
      <div
        style={{
          ...col,
          background: "#fff",
          padding: "14px 14px 50px",
          boxShadow: "0 10px 30px rgba(0,0,0,.15)",
          transform: "rotate(4deg)",
          position: "relative",
        }}
      >
        <div
          style={{ ...row, position: "absolute", top: -18, left: 90, width: 120, height: 36, background: "rgba(255,226,122,.85)", transform: "rotate(-6deg)" }}
        />
        {c.photo ? <Photo c={c} w={280} h={330} /> : <div style={{ ...row, width: 280, height: 330, background: "#e8e4d8" }} />}
      </div>
      <div
        style={{
          ...col,
          background: "#ffe27a",
          padding: "14px 22px",
          marginTop: -30,
          transform: "rotate(-5deg)",
          boxShadow: "0 6px 14px rgba(0,0,0,.12)",
          fontFamily: F.round,
          color: "#3b3000",
        }}
      >
        <div style={{ ...row, fontSize: 22 }}>{L(c, "Ngày nè", "Save the date")}</div>
        <div style={{ ...row, fontSize: 36 }}>{c.date.short}</div>
      </div>
    </div>
  </div>
);

const mixtape = (c: OgCtx) => {
  const reel = <div style={{ ...row, width: 90, height: 90, borderRadius: 45, background: "#d9cdb4", border: "12px solid #6b5444" }} />;
  return (
    <div style={{ ...col, width: "100%", height: "100%", background: "#f2e3c6", fontFamily: F.sans }}>
      <div style={{ ...row, height: 24, background: "#e8692c" }} />
      <div style={{ ...row, height: 24, background: "#e8b13a" }} />
      <div style={{ ...row, height: 24, background: "#1f6f6b" }} />
      <div style={{ ...row, flex: 1, alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            ...col,
            width: 940,
            height: 470,
            background: "#2e2420",
            borderRadius: 34,
            padding: "28px 34px",
            boxShadow: "0 24px 50px rgba(0,0,0,.35)",
            alignItems: "center",
          }}
        >
          <div style={{ ...col, width: "100%", background: "#fdf6e6", borderRadius: 14, overflow: "hidden" }}>
            <div style={{ ...row, height: 16, background: "#e8692c" }} />
            <div style={{ ...row, height: 16, background: "#e8b13a" }} />
            <div style={{ ...col, padding: "14px 30px 18px" }}>
              <div style={{ ...row, justifyContent: "space-between", fontFamily: F.round, fontSize: 28, color: "#e8692c" }}>
                <span>{L(c, "MIXTAPE TỐT NGHIỆP", "GRADUATION MIXTAPE")}</span>
                <span style={{ color: "#2e2420" }}>A</span>
              </div>
              <div
                style={{ ...row, fontFamily: F.hand, fontSize: fit(c.name, 76, 56, 18), color: "#1b3a8a", borderBottom: "2px solid #e6a59a", lineHeight: 1.15 }}
              >
                {`${L(c, "Gửi", "For")} ${c.name}`}
              </div>
              <div
                style={{ ...row, fontSize: 24, color: "#6b5444", marginTop: 8 }}
              >{`♪ ${L(c, "từ", "from")} ${c.host} · ${c.date.short} · ${c.date.time}`}</div>
            </div>
          </div>
          <div
            style={{
              ...row,
              alignItems: "center",
              justifyContent: "center",
              gap: 36,
              marginTop: 26,
              background: "#1c1512",
              borderRadius: 60,
              padding: "14px 40px",
            }}
          >
            {reel}
            <div style={{ ...row, width: 220, height: 54, background: "#5b3a2a", borderRadius: 8 }} />
            {reel}
          </div>
        </div>
      </div>
    </div>
  );
};

const terminal = (c: OgCtx) => (
  <div style={{ ...row, width: "100%", height: "100%", background: "#0a0e13", alignItems: "center", justifyContent: "center", fontFamily: F.mono }}>
    <div style={{ ...col, width: 1080, height: 520, background: "#11161d", borderRadius: 16, border: "2px solid #263241", overflow: "hidden" }}>
      <div style={{ ...row, height: 54, background: "#1a222d", alignItems: "center", padding: "0 22px", gap: 12 }}>
        <div style={{ ...row, width: 18, height: 18, borderRadius: 9, background: "#ff5f56" }} />
        <div style={{ ...row, width: 18, height: 18, borderRadius: 9, background: "#ffbd2e" }} />
        <div style={{ ...row, width: 18, height: 18, borderRadius: 9, background: "#27c93f" }} />
        <div style={{ ...row, marginLeft: 20, color: "#7d8b9c", fontSize: 22 }}>{`~/graduation — ${c.host.toLowerCase().replace(/\s+/g, "-")}`}</div>
      </div>
      <div style={{ ...col, padding: "34px 44px", fontSize: 30, color: "#c9d4e0", gap: 14 }}>
        <div style={row}>
          <span style={{ color: "#5af78e" }}>$&nbsp;</span>
          <span>{`./invite --to "${c.name}"`}</span>
        </div>
        <div style={{ ...row, color: "#57c7ff" }}>{`> ${c.heading}`}</div>
        <div style={{ ...row, fontSize: fit(c.name, 92, 70, 14), color: "#5af78e", lineHeight: 1.1, marginTop: 6 }}>{c.name}</div>
        <div style={{ ...row, color: "#c9d4e0" }}>{`> ${c.date.short} ${c.date.time} @ ${c.venue.length > 28 ? c.venue.slice(0, 27) + "…" : c.venue}`}</div>
        <div style={row}>
          <span style={{ color: "#5af78e" }}>$&nbsp;</span>
          <span style={{ ...row, width: 18, height: 34, background: "#5af78e" }} />
        </div>
      </div>
    </div>
  </div>
);

const boarding = (c: OgCtx) => (
  <div style={{ ...row, width: "100%", height: "100%", background: "#9fcdeb", alignItems: "center", justifyContent: "center", fontFamily: F.sans }}>
    <div style={{ ...row, width: 1080, height: 470, background: "#fffdf8", borderRadius: 26, overflow: "hidden", boxShadow: "0 24px 50px rgba(20,40,75,.3)" }}>
      <div style={{ ...col, flex: 1 }}>
        <div
          style={{
            ...row,
            height: 84,
            background: "#14284b",
            color: "#fff",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 36px",
            fontSize: 30,
            letterSpacing: 4,
          }}
        >
          <span>BOARDING PASS</span>
          <span style={{ fontSize: 24, color: "#9fcdeb" }}>{`GRAD${c.date.year}`}</span>
        </div>
        <div style={{ ...col, padding: "26px 36px", flex: 1 }}>
          <div style={{ ...row, fontSize: 20, color: "#6b7a90", letterSpacing: 3 }}>{L(c, "HÀNH KHÁCH / PASSENGER", "PASSENGER")}</div>
          <div style={{ ...row, fontFamily: F.disp, fontSize: fit(c.name, 84, 64), color: "#14284b", lineHeight: 1.1 }}>{c.name.toUpperCase()}</div>
          <div style={{ ...row, marginTop: 24, gap: 46 }}>
            {[
              [L(c, "NGÀY", "DATE"), c.date.short],
              [L(c, "GIỜ", "TIME"), c.date.time],
              [L(c, "CHUYẾN", "FLIGHT"), c.heading],
            ].map(([k, v]) => (
              <div key={k} style={col}>
                <div style={{ ...row, fontSize: 18, color: "#6b7a90", letterSpacing: 3 }}>{k}</div>
                <div style={{ ...row, fontSize: 32, color: "#14284b" }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ ...col, marginTop: 20 }}>
            <div style={{ ...row, fontSize: 18, color: "#6b7a90", letterSpacing: 3 }}>{L(c, "CỔNG / GATE", "GATE")}</div>
            <div style={{ ...row, fontSize: 28, color: "#14284b" }}>{c.venue}</div>
          </div>
        </div>
      </div>
      <div style={{ ...col, width: 300, borderLeft: "4px dashed #c8d3e0", alignItems: "center", justifyContent: "center", gap: 14 }}>
        {c.photo ? <Photo c={c} w={200} h={240} style={{ borderRadius: 14 }} /> : null}
        <div style={{ ...row, fontSize: 22, color: "#14284b" }}>{`${L(c, "Mời bởi", "Host")} ${c.host}`}</div>
      </div>
    </div>
  </div>
);

const schoolyard = (c: OgCtx) => (
  <div
    style={{
      ...col,
      width: "100%",
      height: "100%",
      background: "#5fc3ff",
      backgroundImage: "linear-gradient(180deg,#5fc3ff,#bfe8ff)",
      fontFamily: F.round,
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
    }}
  >
    <div style={{ ...row, position: "absolute", top: -60, right: -40, width: 260, height: 260, borderRadius: 130, background: "#ffc531" }} />
    {[
      [60, 70, 70],
      [150, 40, 46],
      [40, 200, 54],
      [1000, 470, 64],
      [1090, 400, 44],
      [940, 540, 50],
    ].map(([x, y, s], i) => (
      <div key={i} style={{ ...row, position: "absolute", left: x, top: y, width: s, height: s, borderRadius: s / 2, background: "#ef4a2b", opacity: 0.9 }} />
    ))}
    <div
      style={{
        ...col,
        background: "#fffdf3",
        borderRadius: 30,
        padding: "40px 70px",
        alignItems: "center",
        boxShadow: "0 16px 40px rgba(0,60,120,.25)",
        border: "6px solid #ffc531",
      }}
    >
      <div style={{ ...row, fontSize: 40, color: "#ef4a2b", letterSpacing: 2 }}>{c.heading}</div>
      <div style={{ ...row, fontFamily: F.sans, fontSize: 28, color: "#2b5a7a", marginTop: 8 }}>{c.dear}</div>
      <div style={{ ...row, fontFamily: F.hand, fontSize: fit(c.name, 110, 84), color: "#1a3d5c", lineHeight: 1.1 }}>{c.name}</div>
      <div style={{ ...row, fontFamily: F.sans, fontSize: 26, color: "#2b5a7a", marginTop: 10 }}>{c.line}</div>
    </div>
  </div>
);

const timetable = (c: OgCtx) => (
  <div style={{ ...row, width: "100%", height: "100%", background: "#ddd5ff", alignItems: "center", justifyContent: "center", fontFamily: F.round }}>
    <div
      style={{
        ...col,
        width: 880,
        background: "#fff",
        borderRadius: 40,
        border: "8px solid #3a6ff7",
        padding: "36px 60px",
        alignItems: "center",
        boxShadow: "0 18px 40px rgba(58,111,247,.25)",
      }}
    >
      <div style={{ ...row, fontSize: 40, color: "#3a6ff7", letterSpacing: 3 }}>{L(c, "NHÃN VỞ", "NOTEBOOK")}</div>
      <div style={{ ...col, width: "100%", marginTop: 16, gap: 10, fontSize: 34, color: "#2b2b45" }}>
        {[
          [L(c, "Họ tên", "Name"), c.name],
          [L(c, "Lớp", "Class"), L(c, "Khách mời đặc biệt", "Special guest")],
          [L(c, "Môn", "Subject"), c.heading],
          [L(c, "Ngày", "Date"), `${c.date.short} · ${c.date.time}`],
        ].map(([k, v]) => (
          <div key={k} style={{ ...row, borderBottom: "3px dashed #c9c2ef", paddingBottom: 6 }}>
            <span style={{ width: 170, color: "#7a72b8" }}>{`${k}:`}</span>
            <span style={{ fontFamily: k === L(c, "Họ tên", "Name") ? F.hand : F.round, fontSize: k === L(c, "Họ tên", "Name") ? 52 : 34, color: "#e63946" }}>
              {v}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const cute = (c: OgCtx) => (
  <div
    style={{
      ...row,
      width: "100%",
      height: "100%",
      background: "#ffd6e3",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: F.round,
      position: "relative",
    }}
  >
    <div style={{ ...row, position: "absolute", left: 90, top: 50, width: 130, height: 130, borderRadius: 65, background: "#ffe17a" }} />
    <div style={{ ...row, position: "absolute", right: 60, bottom: 40, width: 190, height: 190, borderRadius: 95, background: "#a8e6cf" }} />
    <div style={{ ...col, background: "#fffaf4", borderRadius: 50, padding: "40px 80px", alignItems: "center", boxShadow: "0 16px 0 #f4a7c0" }}>
      <div style={{ ...row, alignItems: "center", gap: 18 }}>
        <div style={{ ...col, width: 110, height: 100, position: "relative", alignItems: "center" }}>
          <div style={{ ...row, width: 110, height: 30, background: "#ff7aa2", borderRadius: 8 }} />
          <div style={{ ...row, width: 96, height: 70, background: "#ffb3c8", borderRadius: "0 0 10px 10px" }} />
          <div style={{ ...row, position: "absolute", left: 47, top: 0, width: 16, height: 100, background: "#ffe17a" }} />
        </div>
        <div style={{ ...row, fontSize: 46, color: "#ff5c8a" }}>{c.heading}</div>
      </div>
      <div style={{ ...row, fontFamily: F.sans, fontSize: 28, color: "#9a6b7b", marginTop: 14 }}>{c.dear}</div>
      <div style={{ ...row, fontSize: fit(c.name, 104, 66), color: "#5b3a4a", lineHeight: 1.05 }}>{c.name}</div>
      <div style={{ ...row, fontFamily: F.sans, fontSize: 26, color: "#9a6b7b", marginTop: 10 }}>{c.line}</div>
    </div>
  </div>
);

const trailer = (c: OgCtx) => (
  <div style={{ ...row, width: "100%", height: "100%", background: "#0b0b0b", fontFamily: F.sans, color: "#e9e4d8" }}>
    {c.photo ? (
      <div style={{ ...row, width: 460, height: 630, position: "relative" }}>
        <Photo c={c} w={460} h={630} style={{ filter: "grayscale(1)" }} />
        <div style={{ ...row, position: "absolute", inset: 0, backgroundImage: "linear-gradient(90deg, transparent 50%, #0b0b0b)" }} />
      </div>
    ) : null}
    <div style={{ ...col, flex: 1, justifyContent: "center", padding: "0 70px" }}>
      <div style={{ ...row, fontSize: 24, letterSpacing: 8, color: "#e9c46a" }}>{L(c, "SẮP CÔNG CHIẾU", "COMING SOON")}</div>
      <div style={{ ...row, fontFamily: F.disp, fontSize: 64, lineHeight: 1, marginTop: 14 }}>{c.heading}</div>
      <div style={{ ...row, fontSize: 24, letterSpacing: 5, color: "#9a9a9a", marginTop: 30 }}>{L(c, "KHÁCH MỜI ĐẶC BIỆT", "SPECIAL GUEST")}</div>
      <div style={{ ...row, fontFamily: F.disp, fontSize: fit(c.name, 86, 64), color: "#e9c46a", lineHeight: 1.05 }}>{c.name}</div>
      <div
        style={{ ...row, fontSize: 26, color: "#bdbdbd", marginTop: 26, borderTop: "2px solid #333", paddingTop: 18 }}
      >{`${c.date.short} · ${c.date.time} · ${c.host}`}</div>
    </div>
  </div>
);

const viewfinder = (c: OgCtx) => {
  const corner = (pos: Record<string, number>, b: Record<string, string>) => (
    <div style={{ ...row, position: "absolute", width: 70, height: 70, ...pos, ...b }} />
  );
  const line = "5px solid #f2f2f2";
  return (
    <div style={{ ...row, width: "100%", height: "100%", background: "#0c0c0c", fontFamily: F.mono, color: "#f2f2f2", position: "relative" }}>
      {c.photo ? <Photo c={c} w={1200} h={630} style={{ position: "absolute", left: 0, top: 0, opacity: 0.45 }} /> : null}
      {corner({ left: 40, top: 40 }, { borderLeft: line, borderTop: line })}
      {corner({ right: 40, top: 40 }, { borderRight: line, borderTop: line })}
      {corner({ left: 40, bottom: 40 }, { borderLeft: line, borderBottom: line })}
      {corner({ right: 40, bottom: 40 }, { borderRight: line, borderBottom: line })}
      <div style={{ ...row, position: "absolute", top: 64, left: 80, alignItems: "center", gap: 12, fontSize: 28 }}>
        <div style={{ ...row, width: 22, height: 22, borderRadius: 11, background: "#ff3b30" }} />
        <span>REC</span>
      </div>
      <div style={{ ...row, position: "absolute", top: 64, right: 80, fontSize: 26, color: "#b6ff3b" }}>{`${c.date.short} ${c.date.time}`}</div>
      <div style={{ ...col, position: "absolute", left: 80, right: 80, bottom: 70 }}>
        <div style={{ ...row, fontSize: 26, color: "#b6ff3b" }}>{`${c.heading} · f/1.8 · 1/125 · ISO 400`}</div>
        <div
          style={{
            ...row,
            fontFamily: F.disp,
            fontSize: fit(c.name, 100, 70),
            lineHeight: 1.05,
            margin: "6px 0 10px",
            textShadow: "0 4px 20px rgba(0,0,0,.6)",
          }}
        >
          {c.name}
        </div>
        <div style={{ ...row, fontFamily: F.sans, fontSize: 26, color: "#dcdcdc" }}>{c.line}</div>
      </div>
    </div>
  );
};

const neon = (c: OgCtx) => (
  <div
    style={{
      ...row,
      width: "100%",
      height: "100%",
      background: "#0d0820",
      backgroundImage: "radial-gradient(circle at 30% 30%, #2a1450, #0d0820 70%)",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: F.sans,
    }}
  >
    <div style={{ ...row, alignItems: "center", gap: 60 }}>
      {c.photo ? (
        <div style={{ ...row, border: "6px solid #38f2ff", borderRadius: 24, overflow: "hidden", boxShadow: "0 0 30px #38f2ff, 0 0 60px rgba(56,242,255,.5)" }}>
          <Photo c={c} w={300} h={380} />
        </div>
      ) : null}
      <div style={{ ...col, maxWidth: 680 }}>
        <div style={{ ...row, fontFamily: F.round, fontSize: 52, color: "#ffd1ee", textShadow: "0 0 12px #ff4fb8, 0 0 30px #ff4fb8" }}>{c.heading}</div>
        <div style={{ ...row, fontSize: 28, color: "#a9a4d6", marginTop: 20 }}>{c.dear}</div>
        <div
          style={{
            ...row,
            fontFamily: F.hand,
            fontSize: fit(c.name, 108, 80),
            color: "#dffcff",
            lineHeight: 1.1,
            textShadow: "0 0 14px #38f2ff, 0 0 34px #38f2ff",
          }}
        >
          {c.name}
        </div>
        <div style={{ ...row, fontSize: 26, color: "#c9c3ef", marginTop: 14 }}>{c.line}</div>
      </div>
    </div>
  </div>
);

export const ogStyles: Record<string, (c: OgCtx) => ReactElement> = {
  film,
  diary,
  mixtape,
  terminal,
  boarding,
  schoolyard,
  timetable,
  cute,
  trailer,
  viewfinder,
  neon,
};
