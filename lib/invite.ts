/* =========================================================
   THÔNG TIN THIỆP MỜI — chỉ cần sửa file này.
   Mọi giá trị dưới đây là DỮ LIỆU MẪU, thay bằng thông tin thật.
   ========================================================= */
export const invite = {
  graduate: {
    name: "Nguyễn Minh Anh", // Tên người tốt nghiệp
    shortName: "Minh Anh", // Tên gọi thân mật (dùng trong lời mời)
    selfPronoun: "mình", // Cách xưng: mình / tớ / tui / em...
    degree: "Cử nhân Khoa học Máy tính",
    school: "Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM",
    classOf: "2026",
  },
  /* ẢNH: bỏ file vào thư mục public/photos/ rồi ghi tên file ở đây, ví dụ "/photos/chan-dung.jpg".
     Để trống "" thì thiệp hiện khung ảnh tạm. Ảnh dọc (tỉ lệ 3:4 hoặc 4:5) đẹp nhất. */
  photos: {
    portrait: "", // Ảnh chính ở đầu thiệp
    gallery: [
      { src: "", caption: "Ngày đầu nhập học" },
      { src: "", caption: "Áo cử nhân" },
      { src: "", caption: "Cùng hội bạn thân" },
      { src: "", caption: "Góc trường quen thuộc" },
      { src: "", caption: "Ném mũ!" },
    ],
  },
  event: {
    title: "Lễ tốt nghiệp",
    start: "2027-01-16T08:30:00+07:00", // Giờ bắt đầu (giữ đuôi +07:00 cho giờ Việt Nam)
    durationMinutes: 180,
    venue: "Hội trường lớn, cơ sở Linh Trung",
    address: "Khu phố 6, P. Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh",
    mapUrl: "", // Dán link Google Maps nếu có, để trống = tự tìm theo địa chỉ
  },
  // {guest} = danh xưng của khách (hoặc tên nếu không có danh xưng)
  message:
    "Bốn năm, vô số đêm thức trắng và không ít gói mì. Ngày mình khoác áo cử nhân sẽ trọn vẹn hơn rất nhiều nếu có {guest} ở đó.",
  // Nút "Báo mình biết": link Zalo (https://zalo.me/09xxxxxxxx) hoặc Messenger (https://m.me/ten.facebook). Để trống = ẩn nút.
  contactUrl: "",
  contactLabel: "Báo mình biết nhé",
  // Cách gọi khi link không có tên khách
  fallbackGuest: "bạn",
  // Tin nhắn gợi ý ở trang tạo link. {guest} = danh xưng + tên, {call} = danh xưng (hoặc tên), {link} = đường link
  shareTemplate: "Gửi {guest}, mời {call} đến chung vui ngày tốt nghiệp của mình nha 🎓 {link}",
};

export type Invite = typeof invite;

export function initials(name: string) {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (!w.length) return "";
  return (w.length > 1 ? w[w.length - 2][0] + w[w.length - 1][0] : w[0][0]).toUpperCase();
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
