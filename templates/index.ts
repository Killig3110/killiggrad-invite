/* Danh sách mẫu thiệp. Thêm mẫu mới:
   1. Tạo thư mục templates/<id>/ với một component nhận { view: InviteView } (xem lib/view.ts).
   2. Khai báo component ở đây và thêm tên, mô tả, màu vào lib/templates-meta.ts.
   id dùng trong link (?m=<id>) và trong lib/invite.ts (template). */
import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { InviteView } from "@/lib/view";

// Nạp động: chỉ font, CSS và JS của mẫu đang hiển thị được tải về.
const components: Record<string, ComponentType<{ view: InviteView }>> = {
  film: dynamic(() => import("./film/FilmCard")),
  nhatky: dynamic(() => import("./nhatky/DiaryCard")),
  mixtape: dynamic(() => import("./mixtape/MixtapeCard")),
  terminal: dynamic(() => import("./terminal/TerminalCard")),
  chuyenbay: dynamic(() => import("./chuyenbay/BoardingCard")),
  santruong: dynamic(() => import("./santruong/SanTruongCard")),
  tkb: dynamic(() => import("./tkb/TkbCard")),
  dethuong: dynamic(() => import("./dethuong/CuteCard")),
  trailer: dynamic(() => import("./trailer/TrailerCard")),
  ongkinh: dynamic(() => import("./ongkinh/ViewfinderCard")),
  neon: dynamic(() => import("./neon/NeonCard")),
};

export function getTemplate(id: string | undefined, fallback: string) {
  const key = id && components[id] ? id : components[fallback] ? fallback : "film";
  return { id: key, Component: components[key] };
}
