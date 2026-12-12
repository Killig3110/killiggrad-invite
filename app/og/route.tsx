import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { invite, capitalize, initials } from "@/lib/invite";
import { decodeGuest, guestLabel } from "@/lib/guest";

// Ảnh xem trước 1200×630 hiện khi dán link vào Zalo/Messenger/Facebook, có tên khách.
export async function GET(req: Request) {
  const to = new URL(req.url).searchParams.get("to") ?? "";
  const guest = to ? decodeGuest(to) : null;
  const name = capitalize(guestLabel(guest) || invite.fallbackGuest);
  const g = invite.graduate;
  const day = new Date(invite.event.start).toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });

  const [serif, sans] = await Promise.all([
    readFile(join(process.cwd(), "assets/PlayfairDisplay-SemiBold.ttf")),
    readFile(join(process.cwd(), "assets/Inter-Medium.ttf")),
  ]);

  const gold = "#B08D57";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1F2A44", fontFamily: "Inter" }}>
        <div
          style={{
            width: 1060,
            height: 500,
            background: "#FBF8F1",
            borderRadius: 16,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            border: `2px solid ${gold}`,
            position: "relative",
            padding: "0 60px",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 36,
              width: 84,
              height: 84,
              borderRadius: 42,
              background: "#a8834e",
              color: "#fdf6e6",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "Playfair",
              fontSize: 32,
            }}
          >
            {initials(g.name)}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#5b6684", marginTop: 70 }}>Thân mời</div>
          <div
            style={{
              display: "flex",
              fontFamily: "Playfair",
              fontSize: name.length > 18 ? 72 : 92,
              color: "#1F2A44",
              lineHeight: 1.1,
              marginTop: 8,
              textAlign: "center",
            }}
          >
            {name}
          </div>
          <div style={{ display: "flex", width: 90, height: 2, background: gold, margin: "26px 0" }} />
          <div style={{ display: "flex", fontSize: 32, color: "#1F2A44" }}>
            đến dự lễ tốt nghiệp của {g.shortName} · {day}
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Playfair", data: serif, weight: 600, style: "normal" },
        { name: "Inter", data: sans, weight: 500, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" },
    },
  );
}
