import type { Metadata } from "next";
import {
  Anton,
  Baloo_2,
  Bungee,
  Chakra_Petch,
  Fraunces,
  Inter,
  JetBrains_Mono,
  Lexend,
  Patrick_Hand,
  Space_Mono,
  Unbounded,
} from "next/font/google";
import { adminTheme } from "@/lib/admin-theme";
import "./themes.css";
import { adminLang } from "@/lib/admin-lang";
import { adminText } from "@/lib/admin-dict";
import s from "./generator.module.css";

const sans = Inter({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});
// Heading fonts of the admin themes (app/admin/themes.css). Not preloaded: a file is only downloaded when its theme is on.
const th0 = Fraunces({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-film",
  preload: false,
});
const th1 = Patrick_Hand({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-diary",
  preload: false,
});
const th2 = Bungee({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-mixtape",
  preload: false,
});
const th3 = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700"],
  variable: "--th-mono",
  preload: false,
});
const th4 = Space_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["700"],
  variable: "--th-boarding",
  preload: false,
});
const th5 = Baloo_2({
  subsets: ["latin", "vietnamese"],
  weight: ["700", "800"],
  variable: "--th-round",
  preload: false,
});
const th6 = Lexend({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-timetable",
  preload: false,
});
const th7 = Anton({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  variable: "--th-trailer",
  preload: false,
});
const th8 = Chakra_Petch({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-viewfinder",
  preload: false,
});
const th9 = Unbounded({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--th-neon",
  preload: false,
});
const themeFonts = [th0, th1, th2, th3, th4, th5, th6, th7, th8, th9]
  .map((f) => f.variable)
  .join(" ");

// Always check login and read the latest content on every request
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: adminText[await adminLang()].meta,
    robots: { index: false, follow: false },
    // "Add to Home Screen" opens the admin as an app; on iPhone that is what lets push notifications through
    manifest: "/admin.webmanifest",
    appleWebApp: { capable: true, title: "KilligGrad", statusBarStyle: "default" },
  };
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { pref, theme } = await adminTheme();
  return (
    <div
      data-admin-root
      data-admin-theme={theme || undefined}
      data-admin-theme-pref={pref}
      data-admin-theme-base={theme}
      className={`${s.root} ${sans.variable} ${themeFonts}`}
    >
      {children}
    </div>
  );
}
