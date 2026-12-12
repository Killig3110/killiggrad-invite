import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { adminLang } from "@/lib/admin-lang";
import { adminText } from "@/lib/admin-dict";
import s from "./generator.module.css";

const sans = Inter({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-sans" });

// Always check login and read the latest content on every request
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: adminText[await adminLang()].meta, robots: { index: false, follow: false } };
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div data-admin-root className={`${s.root} ${sans.variable}`}>{children}</div>;
}
