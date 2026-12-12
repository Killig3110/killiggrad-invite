# Thiệp mời tốt nghiệp + trang tạo link

Trang tĩnh thuần (HTML/CSS/JS), không cần server hay database, deploy miễn phí.

| File | Dùng để |
|---|---|
| `config.js` | **Thông tin thiệp: chỉ cần sửa file này** (tên, trường, ngày giờ, địa điểm, lời nhắn, link Zalo/Messenger) |
| `index.html` | Thiệp mời. Đọc tên khách từ link `?to=...` |
| `tao-link.html` | Trang tạo link riêng cho từng khách (một người hoặc cả danh sách) |
| `link.js` | Mã hoá tên khách vào link (không cần sửa) |
| `photo.jpg` | (tuỳ chọn) ảnh chân dung, rồi đặt `photo: "photo.jpg"` trong `config.js` |

## Cách link hoạt động
`https://ten-trang/?to=YW5ofFR1deG6pW4` → mã trong link là "danh xưng|tên" (UTF‑8, base64url),
nên tên tiếng Việt có dấu không bị lỗi và link nhìn gọn. Link gõ tay cũng chạy: `?xh=anh&ten=Tuấn`.

Lưu ý: ai cũng có thể sửa link để đổi tên hiển thị. Với thiệp gửi bạn bè thì không sao.
Bản xem trước khi dán link vào Zalo/Messenger hiện tiêu đề chung (trang tĩnh không thể đổi theo tên khách).

## Deploy miễn phí (chọn 1)
- **Netlify Drop**: vào https://app.netlify.com/drop, kéo thả cả thư mục. Xong.
- **Cloudflare Pages**: Workers & Pages → Create → Pages → Upload assets → kéo thả thư mục.
- **GitHub Pages**: đẩy thư mục lên repo, Settings → Pages → Deploy from branch `main` / root.

Sau khi deploy, mở `https://ten-trang/tao-link.html` để tạo link. Nếu muốn, điền `siteUrl` trong `config.js`.

## Thử trên máy
`python3 -m http.server` trong thư mục này, rồi mở http://localhost:8000/tao-link.html
