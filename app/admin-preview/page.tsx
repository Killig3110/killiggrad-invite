import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getInvite } from "@/lib/content";
import Preview from "./Preview";

// Live preview for the content editor: shown in an iframe on /admin/content, receives the unsaved draft by postMessage.
// Lives outside /admin so the admin page styles don't leak into the templates.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { owner } = await requireAdmin();
  const edit = (await searchParams).edit === "1";
  return <Preview initial={await getInvite(owner)} edit={edit} />;
}
