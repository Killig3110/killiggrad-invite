/* Danh sách mẫu thiệp. Thêm mẫu mới:
   1. Tạo thư mục templates/<id>/ với một component nhận { view: InviteView }.
   2. Khai báo ở đây. id dùng trong link (?mau=<id>) và trong lib/invite.ts (template). */
import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { InviteView } from "@/lib/view";

// Nạp động: chỉ font, CSS và JS của mẫu đang hiển thị được tải về.
const FilmCard = dynamic(() => import("./film/FilmCard"));
const ClassicCard = dynamic(() => import("./classic/ClassicCard"));

export type Template = { id: string; label: string; Component: ComponentType<{ view: InviteView }> };

export const templates: Template[] = [
  { id: "film", label: "Cuộn phim", Component: FilmCard },
  { id: "classic", label: "Cổ điển", Component: ClassicCard },
];

export const templateIds = templates.map((t) => t.id);

export function getTemplate(id: string | undefined, fallback: string) {
  return templates.find((t) => t.id === id) ?? templates.find((t) => t.id === fallback) ?? templates[0];
}
