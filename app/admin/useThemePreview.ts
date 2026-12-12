"use client";

/* When the admin look follows the template ("Giao diện theo mẫu thiệp"), picking a template on a page shows its
   look right away, before anything is saved. Leaving the page (or picking nothing) puts back the look the server
   drew from the saved invite (data-admin-theme-base, app/admin/layout.tsx). */
import { useEffect } from "react";

export function useThemePreview(template: string | null) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-admin-root]");
    if (!root || root.dataset.adminThemePref !== "auto") return;
    const restore = () => {
      const base = root.dataset.adminThemeBase ?? "";
      if (base) root.setAttribute("data-admin-theme", base);
      else root.removeAttribute("data-admin-theme");
    };
    if (template) root.setAttribute("data-admin-theme", template);
    else restore();
    return restore;
  }, [template]);
}
