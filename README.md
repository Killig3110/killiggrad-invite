# Thiệp mời tốt nghiệp + trang tạo link theo tên khách

Next.js (App Router), không database; nội dung sửa ở admin được lưu trên Vercel Blob.

Tài liệu đầy đủ (bối cảnh, kiến trúc, deploy, việc còn lại): [docs/](docs/README.md). Deploy miễn phí trên **Vercel (gói Hobby)**.

- `/` thiệp mời. Đọc tên khách từ link `?to=...` và gọi đúng tên họ. Có 11 mẫu: Cuộn phim (`film`), Nhật ký (`nhatky`), Mixtape (`mixtape`), Terminal (`terminal`), Vé máy bay (`chuyenbay`), Sân trường (`santruong`), Thời khoá biểu (`tkb`), Dễ thương (`dethuong`), Trailer phim (`trailer`), Ống kính (`ongkinh`), Đêm neon (`neon`).
- `/admin` khu của chủ thiệp (cần mật khẩu): tạo link cho từng khách và sửa thông tin, ảnh ở `/admin/thong-tin`. (`/tao-link` cũ chuyển về đây.)
- `/og?to=...` ảnh xem trước 1200×630 có tên khách, hiện khi dán link vào Zalo/Messenger/Facebook.

## Mẫu thiệp
- Mẫu mặc định đặt ở `template` trong `lib/invite.ts`.
- Mỗi khách có thể nhận một mẫu riêng: chọn ở `/admin` (tạo hàng loạt thì tự xoay vòng). Mẫu được gói luôn trong mã `?to=`, hoặc thêm `&m=santruong` vào link.
- Trên thiệp có nút **Đổi mẫu** để khách xem mẫu khác, tên khách giữ nguyên.
- Thêm mẫu mới: tạo `templates/<id>/` với một component nhận `{ view: InviteView }` (`lib/view.ts`), khai báo trong `templates/index.ts` và `lib/templates-meta.ts`.

## Sửa thông tin thiệp
Vào **`/admin/thong-tin`**, sửa rồi bấm Lưu (cần bật Vercel Blob, xem bên dưới). `lib/invite.ts` chỉ còn là nội dung mặc định khi chưa lưu gì: tên, ngành, trường, ngày giờ, địa điểm, lời mời, lá thư, ảnh, link Zalo/Messenger. Tên, ngày giờ hiện là dữ liệu mẫu; ảnh là bộ test trong `public/photos/test/`.

### Thêm ảnh (sau buổi chụp pre-grad)
1. Bỏ ảnh vào `public/photos/`, ví dụ `public/photos/chan-dung.jpg`.
2. Trong `lib/invite.ts`, phần `photos`:
   - `portrait`: ảnh chính. `position` (ví dụ `"50% 30%"`) chọn phần ảnh được giữ khi cắt khung.
   - `stamp`: ảnh nhỏ trên con tem phong bì (mẫu Cuộn phim).
   - `gallery`: mỗi ảnh một dòng `{ src, caption }`. Thứ tự là thứ tự trên dải phim; 5 ảnh đầu lên bảng polaroid, `wide: true` cho ảnh chiếm cả hàng.
3. Ảnh để trống `""` sẽ hiện khung tạm. Next.js tự nén ảnh, ảnh gốc khoảng 2000px là đủ.

## Cách link hoạt động
`https://ten-trang/?to=YW5ofFR1deG6pW4`: mã là "danh xưng|tên|mẫu" (UTF-8, base64url) nên tên tiếng Việt có dấu không lỗi. Link gõ tay cũng chạy: `?xh=anh&ten=Tuấn&m=film`.
Ai sửa link cũng đổi được tên hiển thị. Với thiệp gửi bạn bè thì không sao.

## Chạy trên máy
```bash
npm install
ADMIN_PASSWORD=matkhau-thu-tren-may-123 SESSION_SECRET=$(openssl rand -base64 32) npm run dev   # http://localhost:3000/admin
```

## Deploy lên Vercel (miễn phí)
1. Vào https://vercel.com/new, đăng nhập bằng GitHub, chọn repo này, bấm Deploy (không cần cấu hình gì).
2. Settings > Environment Variables: thêm `ADMIN_PASSWORD` (mật khẩu khu admin, ít nhất 16 ký tự) và `SESSION_SECRET` (chuỗi ngẫu nhiên ít nhất 32 ký tự, tạo bằng `openssl rand -base64 32`).
3. Storage > Create Database > Blob (Public) > Connect vào project, rồi Redeploy.
4. Mở `https://<ten-du-an>.vercel.app/admin` để đăng nhập, tạo link và sửa thông tin.
5. Nếu gắn tên miền riêng, đặt biến môi trường `NEXT_PUBLIC_SITE_URL=https://ten-mien-cua-ban` để ảnh xem trước dùng đúng tên miền.
