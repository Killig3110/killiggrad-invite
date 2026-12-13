import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { requireAdmin } from "@/lib/auth";
import { getInvite } from "@/lib/content";
import { loadRecap, type RecapData } from "@/lib/recap-data";
import type { Lang } from "@/lib/i18n";
import { buildView } from "@/lib/view";
import { themeFonts } from "../../theme-fonts";
import RecapLive from "./RecapLive";
import "../../themes.css";

// Live preview for the Recap page in admin: shown in an iframe on /admin/recap, gets the unsaved settings by
// postMessage. Lives outside /admin so the admin styles don't leak into the recap.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recap preview", robots: { index: false, follow: false } };

const sans = Inter({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-sans", preload: false });

export default async function Page() {
  const { owner } = await requireAdmin();
  const invite = await getInvite(owner);
  // Loaded with every option on (names, photo wall) and without the owner's photos: the preview turns the parts on
  // and off and adds the photos from the unsaved settings itself
  const all = { ...invite, recap: { ...invite.recap, photos: [], showNames: true, wall: true } };
  const langs: Lang[] = invite.en.on ? ["vi", "en"] : ["vi"];
  const loaded = await Promise.all(langs.map((l) => loadRecap(owner, all, l, undefined, "")));
  const data = Object.fromEntries(langs.map((l, i) => [l, loaded[i]])) as Partial<Record<Lang, RecapData>>;
  const dates = Object.fromEntries(langs.map((l) => [l, buildView(null, invite, l, owner).date.short])) as Partial<Record<Lang, string>>;
  return (
    <RecapLive
      owner={owner}
      initial={invite.recap}
      template={invite.template}
      host={invite.graduate.shortName}
      dates={dates}
      data={data}
      fonts={`${sans.variable} ${themeFonts}`}
    />
  );
}
