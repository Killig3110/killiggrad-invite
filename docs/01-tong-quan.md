# 1. Tổng quan

## Mục tiêu
Chủ thiệp (Huỳnh Thanh Duy, tên hiển thị trên Claude là "Phat", gọi là **admin**) tốt nghiệp ngành Công nghệ thông tin ở HCMUTE và muốn gửi thiệp mời điện tử cho bạn bè, người thân (**khách mời**).

- Mỗi khách nhận một link riêng. Mở link, thiệp gọi đúng tên và danh xưng của họ (tiếng Việt có dấu), ví dụ "Thân gửi anh Tuấn".
- Dán link vào Zalo/Messenger phải hiện ảnh xem trước có tên khách.
- Phong cách: vintage, hoài niệm, ảnh chụp phim, dải ảnh chạy. Mobile-first.
- **Chỉ dùng hosting miễn phí.**
- Khách không cần tài khoản. Chỉ admin cần đăng nhập.

## Lịch sử phạm vi
1. **2026-11-23**: ý tưởng ban đầu là một nền tảng cho nhiều người tự làm thiệp (editor, dashboard, đăng nhập, Postgres, R2...). Đã có bản đề xuất kiến trúc, UX và schema (artifact trên claude.ai) nhưng **chưa từng được duyệt hay làm**.
2. **2026-11-23**: thu hẹp: v1 chủ yếu là thiệp của riêng Thanh Duy, hosting miễn phí.
3. **2026-12-12**: **bỏ hẳn nền tảng.** Chỉ còn 1 trang thiệp + công cụ tạo link theo tên khách.
4. Bản đầu là HTML tĩnh (PR 1). Thanh Duy hỏi "sao không dùng React/Next" và chọn **chuyển sang Next.js** (để có ảnh xem trước riêng từng khách).
5. Thiết kế đầu (navy, kem, vàng) bị chê xấu. Làm lại theo phong cách vintage/phim. Thanh Duy duyệt **4 mẫu**: Cuộn phim, Nhật ký, Báo xưa, Mixtape (PR 2, PR 3). Mẫu "Cổ điển" (navy) đã xoá.
6. Thanh Duy muốn "cả hai": mỗi khách được gán một mẫu (trang tạo link tự xoay vòng), và trên thiệp có nút **Đổi mẫu**.
7. Thanh Duy muốn **phân vai**: admin và khách. Trang chủ chỉ là thiệp; công cụ tạo link và chỗ sửa thông tin phải có mật khẩu. Chọn phương án: **`/admin` có mật khẩu + form sửa thông tin và ảnh, lưu trên Vercel Blob** (PR 4).

## Quyết định đã chốt (đừng đổi nếu chưa hỏi Thanh Duy)
- Next.js App Router, deploy Vercel Hobby, không database quan hệ.
- 11 mẫu (xem 02), mẫu mặc định `film`. Báo xưa và Áp phích đã bỏ vì Thanh Duy không thích.
- Tên khách nằm trong link (không lưu danh sách khách trên server).
- Admin đăng nhập bằng một mật khẩu duy nhất (biến môi trường), không tài khoản người dùng.
- Nội dung thiệp + ảnh lưu trên Vercel Blob (miễn phí), có giá trị mặc định trong code.

## Cách làm việc với Thanh Duy
- Thanh Duy viết tiếng Việt, trả lời bằng tiếng Việt.
- Muốn bàn trước các quyết định lớn (kiến trúc, đổi thiết kế).
- Muốn có PR cho mọi thay đổi ("tạo pr đi"), Thanh Duy tự merge.
- Muốn kiểm tra giao diện bằng Playwright so với mockup.
