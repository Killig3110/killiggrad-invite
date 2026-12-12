# Thiệp mời tốt nghiệp + trang tạo link theo tên khách

Next.js (App Router), không database. Deploy miễn phí trên **Vercel (gói Hobby)**.

- `/` thiệp mời. Đọc tên khách từ link `?to=...` và gọi đúng tên họ.
- `/tao-link` trang tạo link cho một người hoặc cả danh sách, kèm lời nhắn để gửi Zalo/Messenger.
- `/og?to=...` ảnh xem trước 1200×630 có tên khách, hiện khi dán link vào Zalo/Messenger/Facebook.

## Sửa thông tin thiệp
Mọi thứ nằm trong **`lib/invite.ts`**: tên, ngành, trường, ngày giờ, địa điểm, lời nhắn, link Zalo/Messenger. Hiện đang là dữ liệu mẫu.

### Thêm ảnh (sau buổi chụp pre-grad)
1. Bỏ ảnh vào `public/photos/`, ví dụ `public/photos/chan-dung.jpg`.
2. Trong `lib/invite.ts`, phần `photos`:
   - `portrait: "/photos/chan-dung.jpg"` cho ảnh lớn ở đầu thiệp (ảnh dọc đẹp nhất, mặt nằm ở nửa trên ảnh vì chữ đè lên nửa dưới).
   - `gallery`: mỗi ảnh một dòng `{ src: "/photos/1.jpg", caption: "Chú thích" }`. Thêm bớt dòng tuỳ ý, xoá hết thì phần bộ ảnh tự ẩn.
3. Ảnh nào để trống `""` sẽ hiện khung ảnh tạm. Next.js tự nén ảnh, nên cứ để ảnh gốc khoảng 2000px là đủ.

## Cách link hoạt động
`https://ten-trang/?to=YW5ofFR1deG6pW4`: mã là "danh xưng|tên" (UTF-8, base64url) nên tên tiếng Việt có dấu không lỗi. Link gõ tay cũng chạy: `?xh=anh&ten=Tuấn`.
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
