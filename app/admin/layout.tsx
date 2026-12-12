import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { adminTheme } from "@/lib/admin-theme";
import "../themes.css";
import { themeFonts } from "../theme-fonts";
import { adminLang } from "@/lib/admin-lang";
import { adminText } from "@/lib/admin-dict";
import s from "./generator.module.css";

const sans = Inter({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});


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
      data-theme-root
      data-admin-theme={theme || undefined}
      data-admin-theme-pref={pref}
      data-admin-theme-base={theme}
      className={`${s.root} ${sans.variable} ${themeFonts}`}
    >
      {children}
    </div>
  );
}
