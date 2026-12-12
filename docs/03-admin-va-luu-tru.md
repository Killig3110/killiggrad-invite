# 3. Khu admin và lưu trữ

## Vai trò
- **Admin** (chủ thiệp): vào `/admin`, cần mật khẩu. Tạo link cho khách, sửa nội dung và ảnh.
- **Khách mời**: chỉ mở link thiệp. Không thấy đường nào vào admin trên thiệp.

## Đăng nhập (`lib/auth.ts`)
- Mật khẩu duy nhất trong biến môi trường `ADMIN_PASSWORD` (ít nhất 16 ký tự) và khoá ký phiên `SESSION_SECRET` (chuỗi ngẫu nhiên, ít nhất 32 ký tự). Thiếu một trong hai thì trang đăng nhập hiện hướng dẫn và không ai vào được.
- Đăng nhập đúng: đặt cookie `kg_admin` = `<giây tạo>.<chữ ký>`, chữ ký là HMAC-SHA256 bằng `SESSION_SECRET` trên giờ tạo và dấu vân tay của mật khẩu. Cookie httpOnly, secure (production), sameSite=lax. Server từ chối token quá 7 ngày, kể cả khi trình duyệt còn giữ cookie.
- Cookie không suy ra được mật khẩu (khác bản cũ, cookie là HMAC của chính mật khẩu nên lộ cookie là dò được mật khẩu).
- Đổi `ADMIN_PASSWORD` hoặc `SESSION_SECRET` trên Vercel + Redeploy là mọi phiên cũ hết hiệu lực. Nút Đăng xuất chỉ xoá cookie trên trình duyệt đó; nghi lộ cookie thì đổi `SESSION_SECRET`.
- So sánh bằng `timingSafeEqual` trên hash. Sai mật khẩu bị trễ 0,8 giây. Mỗi IP sai 5 lần trong 15 phút thì bị chặn tới hết 15 phút (bộ đếm trong bộ nhớ từng máy chủ, chỉ là lớp phụ; lớp chính là mật khẩu dài).
- Header bảo mật cho mọi trang đặt trong `next.config.ts`: `frame-ancestors 'self'` / `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Kiểm tra quyền ở 3 lớp: layout `app/admin/(khu)/layout.tsx`, từng server action (`requireAdmin()`), và API upload (`isAdmin()`).
- `app/admin/layout.tsx` có `dynamic = "force-dynamic"` để trang admin không bị build tĩnh.

## Nội dung thiệp (`lib/content.ts`)
- `getInvite()`: đọc `config/invite.json` trên Vercel Blob (`get(..., { useCache: false })` để luôn mới), rồi `normalize()` gộp với mặc định trong `lib/invite.ts`. Lỗi hoặc chưa có thì dùng mặc định. Dùng `React.cache` để mỗi request chỉ đọc một lần.
- `saveInvite()`: `normalize()` rồi `put()` đè file (public, không thêm hậu tố ngẫu nhiên).
- `normalize()` kiểm tra mọi trường: cắt độ dài, bỏ ký tự điều khiển, ngày giờ phải dạng `YYYY-MM-DDTHH:MM:SS+07:00`, thời lượng 15 đến 720 phút, mẫu phải có trong danh sách, link phải http(s), ảnh chỉ được là `/photos/...`, `/uploads/...` hoặc URL `https://*.public.blob.vercel-storage.com`. Album tối đa 16 ảnh.
- Chạy trên máy (không có `BLOB_READ_WRITE_TOKEN`, không phải production): lưu vào `.data/invite.json` (đã gitignore).
- Production chưa bật Blob: thiệp chạy với nội dung mặc định, nút Lưu bị khoá và trang hiện hướng dẫn bật Blob.

## Ảnh
- Trình duyệt thu nhỏ ảnh còn tối đa 2000px, xuất JPEG 85% (xoá EXIF, kể cả GPS) rồi mới tải lên. Ảnh HEIC trên Chrome không đọc được: báo người dùng đổi sang JPG.
- Production: tải thẳng từ trình duyệt lên Blob bằng `upload()` của `@vercel/blob/client`. `app/admin/api/upload/route.ts` chỉ cấp vé (cần đăng nhập), giới hạn JPEG/PNG/WebP, 8 MB, đường dẫn `photos/...` có hậu tố ngẫu nhiên.
- Chạy trên máy: POST file lên cùng route, lưu vào `public/uploads/` (đã gitignore).
- Xoá ảnh khỏi album **không** xoá file trên Blob (để đơn giản). Gói Hobby có 1 GB, ảnh 2000px khoảng 300 đến 600 KB nên dư dùng.

## Form sửa (`/admin/thong-tin`)
Mẫu mặc định, người tốt nghiệp, ngày giờ và địa điểm, lời mời (`{guest}`), lá thư, ảnh chính (bấm vào ảnh để chọn tâm cắt khung `position`), ảnh con tem, album (chú thích, ảnh ngang, đổi thứ tự, xoá, thêm nhiều ảnh), nút liên hệ, cách gọi mặc định, tin nhắn gửi kèm link. Cảnh báo khi rời trang mà chưa lưu.

## Trang tạo link (`/admin`)
Một người (danh xưng, tên, mẫu) hoặc cả danh sách (mỗi dòng một người, tự tách danh xưng, mẫu xoay vòng hoặc chọn một). Có nút sao chép link, sao chép lời nhắn, chia sẻ. Lịch sử lưu trong localStorage `killiggrad.links` (chỉ trên trình duyệt đó). Có bản mockup thiết kế lại (chưa làm): https://claude.ai/artifact/C6jibXJk59izBPBQGxSNmf.
