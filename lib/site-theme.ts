/* Look of the public home page (and the login page before anyone logs in): "" = the default graduation look,
   or a template's theme (app/themes.css). The visitor's choice is a cookie. */
import { templateOptions } from "./templates-meta";

export const SITE_THEME_COOKIE = "kg_site_theme";
const IDS = new Set<string>(templateOptions.map((t) => t.id));
export const cleanSiteTheme = (v: unknown) => (typeof v === "string" && IDS.has(v) ? v : "");
