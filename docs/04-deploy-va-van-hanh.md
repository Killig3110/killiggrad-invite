# 4. Deploy và vận hành

## Vercel (gói Hobby, miễn phí)
Project đã nối với repo GitHub. Mỗi lần merge vào `main`, Vercel tự deploy.

### Biến môi trường (Vercel > Project > Settings > Environment Variables)
| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `ADMIN_PASSWORD` | Có (để vào admin) | Mật khẩu khu admin, ít nhất 16 ký tự |
| `SESSION_SECRET` | Có (để vào admin) | Khoá ký cookie đăng nhập, chuỗi ngẫu nhiên ít nhất 32 ký tự (tạo bằng `openssl rand -base64 32`). Đổi khoá này là đăng xuất mọi nơi |
| `BLOB_READ_WRITE_TOKEN` | Có (để lưu) | Vercel tự thêm khi nối Blob store vào project |
| `NEXT_PUBLIC_SITE_URL` | Không | Đặt khi dùng tên miền riêng, để ảnh xem trước dùng đúng tên miền. Mặc định lấy `VERCEL_PROJECT_PRODUCTION_URL` |

Đổi biến môi trường xong phải **Redeploy** mới có hiệu lực.

### Bật Vercel Blob (một lần)
1. Vercel > project > tab **Storage** > Create Database > **Blob**.
2. Chọn quyền truy cập **Public** (ảnh cần URL công khai để hiện trên thiệp), Create.
3. Connect vào project (môi trường Production, có thể thêm Preview).
4. Redeploy.

## Chạy trên máy
```bash
npm install
ADMIN_PASSWORD=matkhau-thu-tren-may-123 SESSION_SECRET=$(openssl rand -base64 32) npm run dev   # http://localhost:3000/admin
```
Không có Blob thì nội dung lưu vào `.data/invite.json`, ảnh vào `public/uploads/`. Muốn thử với Blob thật: `vercel env pull .env.local`.

Kiểm tra trước khi mở PR: `npx tsc --noEmit` và `npx next build`. Trên GitHub, mỗi PR còn được build, review và có thể tự merge, xem [07-tu-review-merge.md](07-tu-review-merge.md).

## Kiểm thử giao diện bằng Playwright
Thanh Duy muốn so giao diện với mockup bằng Playwright. Cách đã dùng:
- Chạy app (`next start` hoặc `next dev`), phục vụ thư mục mockup bằng một static server.
- Chụp ở 390x844 (điện thoại) và 1366x880 (máy tính), so sánh bằng mắt, kiểm tra không tràn ngang (`scrollWidth <= innerWidth`) và không có lỗi console.
- Luồng admin đã test: `/tao-link` chuyển sang đăng nhập, sai mật khẩu báo lỗi, đúng thì vào `/admin`, sửa tên và ngày, đổi mẫu mặc định, thêm ảnh, Lưu, mở `/` thấy tên mới, `/og` trả 200, chưa đăng nhập gọi API upload bị 401, Đăng xuất.

## Lưu ý môi trường làm việc của Claude (cloud)
- `drive.google.com` và `*.vercel.app` bị chặn trong shell, dùng trình duyệt cloud để xem.
- Vercel Hobby chỉ cho 100 lần deploy mỗi ngày, và mỗi lần push lên một nhánh có PR là một lần deploy preview, mỗi lần merge vào `main` là một lần deploy production. Gom thay đổi lại, kiểm tra trên máy (`npx tsc --noEmit`, `npx next build`) rồi mới push một lần; không push từng commit sửa nhỏ, không redeploy thủ công khi không cần.
- GitHub chỉ dùng được `gh api` (REST). Trạng thái deploy Vercel: `gh api repos/Killig3110/killiggrad-invite/commits/<sha>/status`.
