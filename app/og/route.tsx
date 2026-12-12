import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { invite, capitalize, initials } from "@/lib/invite";
import { decodeGuest, guestLabel } from "@/lib/guest";
import { buildView } from "@/lib/view";

// Ảnh xem trước 1200×630 khi dán link vào Zalo/Messenger/Facebook, có tên khách.
// ?t=<mẫu> để ảnh hợp với mẫu thiệp; mẫu nào chưa có kiểu riêng thì dùng kiểu "classic".
const font = (f: string) => readFile(join(process.cwd(), "assets", f));

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const to = sp.get("to") ?? "";
  const guest = to ? decodeGuest(to) : null;
  const name = capitalize(guestLabel(guest) || invite.fallbackGuest);
  const view = buildView(guest);
  const g = invite.graduate;
  const opts = (fonts: { name: string; data: Buffer; weight: 500 | 600 | 700 | 900 }[]) => ({
    width: 1200,
    height: 630,
    fonts: fonts.map((f) => ({ ...f, style: "normal" as const })),
    headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" },
  });

  if (sp.get("t") !== "classic") {
    // Kiểu "Cuộn phim": phong bì kraft, tên viết tay, dấu bưu điện
    const [hand, disp, sans] = await Promise.all([font("DancingScript-Bold.ttf"), font("Fraunces-Black.ttf"), font("Inter-Medium.ttf")]);
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#2b221c", fontFamily: "Inter" }}>
          <div
            style={{
              width: 1040,
              height: 520,
              background: "#c4a172",
              borderRadius: 8,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
              transform: "rotate(-1.5deg)",
              boxShadow: "0 30px 60px rgba(0,0,0,.5)",
            }}
          >
            <div style={{ position: "absolute", top: 40, right: 50, width: 120, height: 146, background: "#fbf6ea", border: "6px dotted #c4a172", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Fraunces", fontSize: 44, color: "#a8402c", transform: "rotate(5deg)" }}>
              {initials(g.name)}
            </div>
            <div style={{ position: "absolute", top: 70, right: 190, width: 140, height: 140, borderRadius: 70, border: "3px solid rgba(60,40,30,.55)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: 20, color: "rgba(60,40,30,.65)", transform: "rotate(-14deg)" }}>
              <div style={{ display: "flex" }}>{`${view.date.day}.${view.date.month}`}</div>
              <div style={{ display: "flex" }}>{view.date.year}</div>
            </div>
            <div style={{ position: "absolute", top: 50, left: 60, display: "flex", fontFamily: "Fraunces", fontSize: 34, color: "#2a211b", letterSpacing: 2 }}>LỄ TỐT NGHIỆP</div>
            <div style={{ display: "flex", fontSize: 30, color: "#5a4330", marginTop: 90 }}>Thân gửi</div>
            <div style={{ display: "flex", fontFamily: "Dancing", fontSize: name.length > 18 ? 92 : 120, color: "#2a211b", lineHeight: 1.1, textAlign: "center", padding: "0 40px" }}>{name}</div>
            <div style={{ display: "flex", fontSize: 28, color: "#3d2c20", marginTop: 18 }}>
              {`${g.shortName} mời bạn đến chung vui · ${view.date.short}`}
            </div>
          </div>
        </div>
      ),
      opts([
        { name: "Dancing", data: hand, weight: 700 },
        { name: "Fraunces", data: disp, weight: 900 },
        { name: "Inter", data: sans, weight: 500 },
      ]),
    );
  }

  const [serif, sans] = await Promise.all([font("PlayfairDisplay-SemiBold.ttf"), font("Inter-Medium.ttf")]);
  const gold = "#B08D57";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1F2A44", fontFamily: "Inter" }}>
        <div style={{ width: 1060, height: 500, background: "#FBF8F1", borderRadius: 16, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", border: `2px solid ${gold}`, position: "relative", padding: "0 60px" }}>
          <div style={{ position: "absolute", top: 36, width: 84, height: 84, borderRadius: 42, background: "#a8834e", color: "#fdf6e6", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Playfair", fontSize: 32 }}>
            {initials(g.name)}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#5b6684", marginTop: 70 }}>Thân mời</div>
          <div style={{ display: "flex", fontFamily: "Playfair", fontSize: name.length > 18 ? 72 : 92, color: "#1F2A44", lineHeight: 1.1, marginTop: 8, textAlign: "center" }}>{name}</div>
          <div style={{ display: "flex", width: 90, height: 2, background: gold, margin: "26px 0" }} />
          <div style={{ display: "flex", fontSize: 32, color: "#1F2A44" }}>{`đến dự lễ tốt nghiệp của ${g.shortName} · ${view.date.short}`}</div>
        </div>
      </div>
    ),
    opts([
      { name: "Playfair", data: serif, weight: 600 },
      { name: "Inter", data: sans, weight: 500 },
    ]),
  );
}
