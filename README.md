# Thiệp mời tốt nghiệp + trang tạo link theo tên khách

Next.js (App Router), không database. Deploy miễn phí trên **Vercel (gói Hobby)**.

- `/` thiệp mời. Đọc tên khách từ link `?to=...` và gọi đúng tên họ. Có 4 mẫu: Cuộn phim (`film`), Nhật ký (`nhatky`), Báo xưa (`bao`), Mixtape (`mixtape`).
- `/tao-link` trang tạo link cho một người hoặc cả danh sách, kèm lời nhắn để gửi Zalo/Messenger.
- `/og?to=...` ảnh xem trước 1200×630 có tên khách, hiện khi dán link vào Zalo/Messenger/Facebook.

## Mẫu thiệp
- Mẫu mặc định đặt ở `template` trong `lib/invite.ts`.
- Mỗi khách có thể nhận một mẫu riêng: chọn ở `/tao-link` (tạo hàng loạt thì tự xoay vòng). Mẫu được gói luôn trong mã `?to=`, hoặc thêm `&m=bao` vào link.
- Trên thiệp có nút **Đổi mẫu** để khách xem mẫu khác, tên khách giữ nguyên.
- Thêm mẫu mới: tạo `templates/<id>/` với một component nhận `{ view: InviteView }` (`lib/view.ts`), khai báo trong `templates/index.ts` và `lib/templates-meta.ts`.

## Sửa thông tin thiệp
Mọi thứ nằm trong **`lib/invite.ts`**: tên, ngành, trường, ngày giờ, địa điểm, lời mời, lá thư, ảnh, link Zalo/Messenger. Tên, ngày giờ hiện là dữ liệu mẫu; ảnh là bộ test trong `public/photos/test/`.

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
npm run dev   # http://localhost:3000/tao-link
```

## Deploy lên Vercel (miễn phí)
1. Vào https://vercel.com/new, đăng nhập bằng GitHub, chọn repo này, bấm Deploy (không cần cấu hình gì).
2. Mở `https://<ten-du-an>.vercel.app/tao-link` để tạo link.
3. Nếu gắn tên miền riêng, đặt biến môi trường `NEXT_PUBLIC_SITE_URL=https://ten-mien-cua-ban` để ảnh xem trước dùng đúng tên miền.
