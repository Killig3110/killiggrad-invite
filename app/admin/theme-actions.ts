"use server";

/* Admin look preference for this browser: follow the invite's template (auto), the neutral default, or one theme */
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { cleanThemePref, THEME_COOKIE } from "@/lib/admin-theme";

export async function setAdminTheme(pref: string) {
  await requireAdmin();
  (await cookies()).set(THEME_COOKIE, cleanThemePref(pref), { path: "/admin", maxAge: 31536000, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
}
