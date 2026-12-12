# 2. Kiến trúc

## Stack
- Next.js 16 (App Router, Turbopack), React 19, TypeScript, CSS Modules.
- `next/font/google` (subset `vietnamese`), mỗi mẫu tự nạp font của mình.
- `next/image` cho ảnh (ảnh local trong `public/` và ảnh trên `*.public.blob.vercel-storage.com`).
- `next/og` (satori) cho ảnh xem trước. Lưu ý satori: không hỗ trợ `border-style: dotted`, div nhiều con phải `display:flex`.
- `@vercel/blob` lưu nội dung và ảnh do admin sửa.

## Cấu trúc thư mục
```
app/
  page.tsx              Thiệp (/). Đọc khách từ link, chọn mẫu, render mẫu + nút Đổi mẫu
  TemplateSwitcher.tsx  Nút "Đổi mẫu" + bảng chọn (đổi ?m= trên URL)
  og/route.tsx          Ảnh xem trước 1200x630 (phong bì kraft có tên khách)
  lich.ics/route.ts     File lịch .ics (Lịch iPhone, Outlook...) dựng từ nội dung admin đã lưu
  tao-link/page.tsx     Chuyển hướng sang /admin (đường cũ)
  admin/
    layout.tsx          Font + khung chung, force-dynamic, noindex
    dang-nhap/          Trang đăng nhập
    (khu)/layout.tsx    Bắt buộc đăng nhập cho mọi trang bên trong
    (khu)/page.tsx      /admin = trang tạo link (Generator.tsx), mỗi khách có mã QR (GuestQr.tsx)
    (khu)/thong-tin/    /admin/thong-tin = form sửa nội dung và ảnh (Editor.tsx)
    actions.ts          Server actions: login, logout, save
    api/upload/route.ts Cấp vé tải ảnh lên Blob (hoặc lưu local khi chạy trên máy)
lib/
  invite.ts       Nội dung MẶC ĐỊNH (dùng khi chưa lưu gì ở admin) + kiểu Invite
  content.ts      getInvite() / saveInvite() / normalize(): đọc, ghi, làm sạch nội dung
  auth.ts         Mật khẩu admin, cookie phiên
  guest.ts        Mã hoá / giải mã tên khách trong link
  view.ts         buildView(guest, invite) -> InviteView (dữ liệu hiển thị dùng chung)
  calendar.ts     Sự kiện lịch: link Google Calendar + nội dung file .ics
  hooks.ts        useCountdown, useEnvelope (client)
  templates-meta.ts  Danh sách mẫu (id, tên, mô tả, màu) = thứ tự xoay vòng
  site.ts         URL gốc cho Open Graph
templates/
  index.ts        Registry mẫu (dynamic import) + getTemplate(id, fallback)
  film/ nhatky/ mixtape/ terminal/ chuyenbay/ santruong/ tkb/ dethuong/ trailer/ ongkinh/ neon/   Mỗi mẫu một component nhận { view: InviteView }
  shared/         Pic (next/image hoặc khung trống), icons, AddToCalendar (nút Lưu vào lịch)
public/photos/test/   Ảnh test của Thanh Duy (9 ảnh từ Drive Img_test)
assets/               TTF cho ảnh /og (DancingScript, Fraunces, Inter)
```

## Luồng hiển thị thiệp
1. `app/page.tsx` nhận `searchParams`, gọi `getInvite()` (đọc Blob, thiếu thì dùng `lib/invite.ts`).
2. `guestFromParams()` lấy khách từ `?to=` hoặc `?xh=&ten=`.
3. Chọn mẫu theo thứ tự ưu tiên: `?m=` / `?mau=` > mẫu gói trong token > `invite.template`.
4. `buildView(guest, invite)` tính sẵn ngày giờ (múi giờ Asia/Ho_Chi_Minh), link Google Calendar, link file `.ics`, Maps, lời mời đã thay `{guest}`.
5. Render component của mẫu + `TemplateSwitcher`.
6. `generateMetadata` đặt tiêu đề "Thư mời {khách} · Tốt nghiệp {tên}" và ảnh `/og?t=<mẫu>&to=<token>`.

Trang `/` và `/og` là dynamic (đọc nội dung mới nhất mỗi lần). `/og` cache CDN 1 giờ.

## Định dạng link khách
- `?to=` + base64url(UTF-8 `"danh xưng|tên|mẫu"`), ví dụ `anh|Tuấn|film`. Mẫu có thể bỏ trống.
- Link gõ tay: `?xh=anh&ten=Tuấn&m=santruong`.
- Tên được `clean()`: NFC, bỏ ký tự điều khiển và `|`, tối đa 60 ký tự. React tự escape khi hiển thị.
- Ai sửa link cũng đổi được tên hiển thị. Chấp nhận được với thiệp gửi bạn bè.

## Thêm mẫu mới
Tạo `templates/<id>/` với component nhận `{ view: InviteView }`, khai báo trong `templates/index.ts` và `lib/templates-meta.ts`.
Nút lưu lịch: dùng `<AddToCalendar links={view.links}>Lưu lịch</AddToCalendar>` (từ `templates/shared/AddToCalendar`), đừng tự viết `<a href={links.calendar}>`. Component render một thẻ `<a>` nên vẫn ăn style thanh nút của mẫu (`.bar a`), truyền `className` nếu cần.

Mockup gốc của 4 mẫu nằm ở thư mục dự án `ux/templates/*.html` (bản xem: https://claude.ai/artifact/DFi1hyQk9qf24HHgVneX9Q).

## Thêm vào lịch
Nút "Lưu vào lịch" trên mọi mẫu mở bảng chọn 3 cách, lựa chọn hợp với máy của khách được đưa lên đầu:
- **Google Calendar** (Android, máy tính): link `calendar.google.com/calendar/render`.
- **Lịch iPhone / iPad**: mở `/lich.ics` ngay trong Safari, iOS hiện bảng "Thêm vào lịch".
- **Outlook, lịch khác**: tải cùng file `/lich.ics` (thuộc tính `download`).

Giờ trong file là UTC (`DTSTART:20270108T010000Z` = 08:00 giờ Việt Nam), lịch tự đổi sang giờ của máy. UID cố định nên thêm lại sẽ cập nhật sự kiện cũ. Có nhắc trước 1 ngày. Link `.ics` gắn `?v=<giờ bắt đầu>` để đổi ngày ở admin là link đổi theo. Mở trong trình duyệt của Zalo/Messenger trên iPhone có thể không thêm được file `.ics`, bảng chọn sẽ nhắc khách mở bằng Safari.

## Mã QR từng khách
Ở `/admin`, mỗi link có mã QR (tạo trên trình duyệt bằng thư viện `qrcode`, không cần dịch vụ ngoài). Nút "Tải mã QR" lưu ảnh PNG 1080x1290: mã QR lớn, tên khách và dòng "Quét mã để mở thiệp", để in lên thiệp giấy. Trong bảng "Nhiều người" và "Đã tạo gần đây", nút **QR** ở mỗi dòng mở mã của khách đó.

## Ghi chú từng mẫu
- **film**: phong bì kraft mở ra (giữ trạng thái trong sessionStorage), dải phim chạy, polaroid chính, vé mời có tên khách, đồng hồ đếm ngược, bảng polaroid (5 ảnh đầu, `wide` chiếm cả hàng, có lightbox), lá thư. Trên máy tính có 4 polaroid trang trí hai bên (ảnh 6 đến 9).
- **nhatky**: giấy ô li, ảnh cắt dán, sticker, giấy note.
- **mixtape**: băng cassette (div role=button, không dùng `<button>` vì làm lệch nhãn), tracklist, khung VHS.
- **terminal**: cửa sổ dòng lệnh tối; mỗi lệnh (`whoami`, `sudo invite --guest`, `git log`...) in ra một phần thiệp, hiện dần từng khối. Ảnh kỷ niệm là `ls ~/ky-niem/` (6 ảnh đầu, tên file tạo từ chú thích).
- **chuyenbay**: thẻ lên tàu bay SV → CN, khách là hành khách, ghế và mã vạch suy ra từ tên khách. Bảng giờ bay đếm ngược kiểu bảng lật, ảnh kỷ niệm là bưu thiếp vuốt ngang (6 ảnh đầu).
- **santruong**: mùa hoa phượng: trời xanh, mặt trời, cánh phượng rơi (tắt khi giảm chuyển động), "Bảng tin sân trường" cho thông tin, 6 ảnh đầu, lưu bút.
- **tkb**: thời khoá biểu pastel: tên khách trên nhãn vở, dải T2 đến CN tô đỏ ngày lễ, học bạ vui có ảnh chân dung làm ảnh thẻ, 4 ảnh đầu, lời nhắn mực đỏ kiểu lời phê.
- **dethuong**: màu kẹo pastel, gà con đội mũ vẫy tay (SVG). Mở đầu là hộp quà ghi tên khách, bấm mới mở thiệp (nhớ trong phiên, có nút "Gói quà lại"). 6 ảnh đầu khung bo tròn nhiều kiểu.
- **trailer**: teaser phim tối màu. Ảnh đầu tiên trong album làm nền đen trắng, phóng chậm giữa hai dải letterbox; khách là "khách mời đặc biệt", có lịch chiếu, cảnh trong phim (5 ảnh đầu, đen trắng) và danh đề cuối.
- **ongkinh**: nhìn qua khung ngắm máy ảnh: REC nhấp nháy, đếm ngược hiện như timecode, khung lấy nét trên ảnh chân dung, thông số ISO/f/tốc độ. 6 ảnh đầu thành bản in thử đen trắng, ảnh thứ 2 được khoanh đỏ.
- **neon**: phố đêm đèn neon hồng, xanh. Chữ "Tốt nghiệp rồi!" phát sáng có một chữ chớp, tên khách trong khung kiểu biển OPEN, khung ảnh phát sáng.
- Đã xoá: **bao** (Báo xưa) và **apphich** (Áp phích) theo ý Thanh Duy (12/12/2026). Link cũ có `m=bao`/`m=apphich` tự về mẫu mặc định.
