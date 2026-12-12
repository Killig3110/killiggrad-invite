/* Admin look: by default it follows the template of the logged-in person's invite (their default template),
   so the admin feels like their card. "default" keeps the neutral look. The choice is a cookie on this browser.
   Server only. Colours and fonts are in app/admin/themes.css. */
import "server-only";
import { cookies } from "next/headers";
import { getSession } from "./auth";
import { getInvite } from "./content";
import { cleanSiteTheme, SITE_THEME_COOKIE } from "./site-theme";
import { normalizeTemplateId, templateOptions } from "./templates-meta";

export const THEME_COOKIE = "kg_admin_theme";
export type ThemePref = "auto" | "default" | (typeof templateOptions)[number]["id"];
const IDS = new Set<string>(templateOptions.map((t) => t.id));

export const cleanThemePref = (v: unknown): ThemePref => (v === "default" || (typeof v === "string" && IDS.has(v)) ? (v as ThemePref) : "auto");

/** The preference saved on this browser, and the theme to draw ("" = the neutral default look) */
export async function adminTheme(): Promise<{ pref: ThemePref; theme: string }> {
  const pref = cleanThemePref((await cookies()).get(THEME_COOKIE)?.value);
  if (pref === "default") return { pref, theme: "" };
  if (pref !== "auto") return { pref, theme: pref };
  const session = await getSession();
  if (!session) return { pref, theme: cleanSiteTheme((await cookies()).get(SITE_THEME_COOKIE)?.value) }; // login page: the home page's look
  try {
    const id = normalizeTemplateId((await getInvite(session.owner)).template) ?? "";
    return { pref, theme: IDS.has(id) ? id : "" };
  } catch {
    return { pref, theme: "" };
  }
}
