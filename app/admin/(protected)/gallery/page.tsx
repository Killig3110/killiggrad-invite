/* Main admin: review templates shared to the Community gallery (lib/shared-designs.ts). */
import { adminLang } from "@/lib/admin-lang";
import { requireMain } from "@/lib/auth";
import { getShared, listShared } from "@/lib/shared-designs";
import { scanJs } from "@/lib/js-scan";
import Review, { type ReviewItem } from "./Review";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireMain();
  const lang = await adminLang();
  const list = await listShared().catch(() => []);
  const items: ReviewItem[] = await Promise.all(
    list.map(async (d) => {
      const full = d.scripts ? await getShared(d.id) : null;
      return { id: d.id, owner: d.owner, author: d.author, title: d.title, status: d.status, scripts: d.scripts, jsApproved: d.js_approved, created: d.created_at, scan: full ? scanJs(full.html) : null };
    }),
  );
  return <Review lang={lang} items={items} />;
}
