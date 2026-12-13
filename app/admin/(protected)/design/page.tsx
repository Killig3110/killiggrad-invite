/* Own HTML design: import an invitation .html made elsewhere (see lib/custom-html.ts for the security layers). */
import { adminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { canSave, getInvite, hasBlob } from "@/lib/content";
import { getCustom, scriptsAllowed } from "@/lib/custom-store";
import { customValues } from "@/lib/custom-render";
import { buildView } from "@/lib/view";
import { invitePath } from "@/lib/owner";
import { canStore } from "@/lib/store";
import { listShared } from "@/lib/shared-designs";
import DesignAdmin, { type Candidate } from "./DesignAdmin";

export const dynamic = "force-dynamic";

/** Texts from Invite content that may already be written in the file, with the field each one becomes */
function candidates(owner: string, inv: Awaited<ReturnType<typeof getInvite>>): Candidate[] {
  const v = buildView(null, inv, "vi", owner);
  const d = Number(v.date.day), m = Number(v.date.month), y = v.date.year;
  const list: Candidate[] = [
    { key: "ten", texts: [inv.graduate.name], on: false },
    { key: "ten_goi", texts: [inv.graduate.shortName], on: false },
    { key: "ngay", texts: [v.date.short, `${d}/${m}/${y}`, `${v.date.day}.${v.date.month}.${y}`, `${v.date.day} . ${v.date.month} . ${y}`, `${v.date.day}-${v.date.month}-${y}`, `${d} tháng ${m} năm ${y}`, `${v.date.day} tháng ${v.date.month} năm ${y}`, `${d} tháng ${m}, ${y}`], on: true },
    { key: "thu", texts: [v.date.weekday], on: true },
    { key: "gio", texts: [v.date.time, v.date.time.replace(":", "h"), v.date.time.replace(":", "g")], on: true },
    { key: "dia_diem", texts: [inv.event.venue], on: true },
    { key: "dia_chi", texts: [inv.event.address], on: true },
    { key: "truong", texts: [inv.graduate.school], on: false },
    { key: "nganh", texts: [inv.graduate.degree], on: false },
  ];
  return list.map((c) => ({ ...c, texts: [...new Set(c.texts.map((t) => t.trim()).filter((t) => t.length >= 3))] })).filter((c) => c.texts.length);
}

export default async function Page() {
  const { owner, name } = await requireAdmin();
  const [lang, invite, design, gallery, mine] = await Promise.all([
    adminLang(),
    getInvite(owner),
    getCustom(owner),
    listShared({ status: "approved" }).catch(() => []),
    listShared({ owner }).catch(() => []),
  ]);
  return (
    <DesignAdmin
      lang={lang}
      path={invitePath(owner)}
      frame={`/frame${owner === "main" ? "" : `?u=${owner}`}`}
      saved={design?.html ? { html: design.html, enabled: design.enabled, scripts: design.scripts, name: design.name, updatedAt: design.updated_at } : null}
      scriptsAllowed={await scriptsAllowed(owner)}
      sample={customValues({ prefix: "anh", name: "Tuấn" }, invite, owner)}
      candidates={candidates(owner, invite)}
      canStore={canStore()}
      store={hasBlob() ? "blob" : canSave() ? "local" : "none"}
      owner={owner}
      me={name}
      gallery={gallery.map((d) => ({ id: d.id, title: d.title, author: d.author, js: d.js_approved, mine: d.owner === owner }))}
      mine={mine.map((d) => ({ id: d.id, title: d.title, status: d.status, js: d.scripts, jsApproved: d.js_approved }))}
    />
  );
}
