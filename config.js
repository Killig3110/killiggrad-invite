/* =========================================================
   THÔNG TIN THIỆP MỜI — chỉ cần sửa file này.
   Mọi giá trị dưới đây là DỮ LIỆU MẪU, thay bằng thông tin thật.
   ========================================================= */
window.INVITE = {
  graduate: {
    name: "Nguyễn Minh Anh",          // Tên người tốt nghiệp
    shortName: "Minh Anh",            // Tên gọi thân mật (dùng trong lời mời)
    selfPronoun: "mình",              // Cách xưng: mình / tớ / tui / em...
    degree: "Cử nhân Khoa học Máy tính",
    school: "Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM",
    classOf: "2026",
    photo: ""                         // Ví dụ "photo.jpg" (đặt cùng thư mục). Để trống = hiện chữ viết tắt.
  },
  event: {
    title: "Lễ tốt nghiệp",
    start: "2027-01-16T08:30:00+07:00", // Giờ bắt đầu (giữ đuôi +07:00 cho giờ Việt Nam)
    durationMinutes: 180,
    venue: "Hội trường lớn, cơ sở Linh Trung",
    address: "Khu phố 6, P. Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh",
    mapUrl: ""                        // Dán link Google Maps nếu có, để trống = tự tìm theo địa chỉ
  },
  message:
    "Bốn năm, vô số đêm thức trắng và không ít gói mì. Ngày mình khoác áo cử nhân sẽ trọn vẹn hơn rất nhiều nếu có {guest} ở đó.",
  // Nút "Báo mình biết": link Zalo (https://zalo.me/09xxxxxxxx) hoặc Messenger (https://m.me/ten.facebook). Để trống = ẩn nút.
  contactUrl: "",
  contactLabel: "Báo mình biết nhé",
  // Câu chào khi không có tên khách trong link
  fallbackGuest: "bạn",
  // Mẫu tin nhắn gợi ý ở trang tạo link. {guest} = danh xưng + tên, {call} = danh xưng (hoặc tên nếu không có), {link} = đường link
  shareTemplate: "Gửi {guest}, mời {call} đến chung vui ngày tốt nghiệp của mình nha 🎓 {link}",
  // Địa chỉ trang sau khi deploy, ví dụ "https://minhanh-grad.pages.dev/". Để trống = tự lấy theo trang hiện tại.
  siteUrl: ""
};
