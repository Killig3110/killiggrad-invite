/* =========================================================
   THÔNG TIN THIỆP MỜI — chỉ cần sửa file này.
   Tên, trường, ngày giờ bên dưới là DỮ LIỆU MẪU. Ảnh đang dùng bộ test (public/photos/test/).
   ========================================================= */
export const invite = {
  // Mẫu thiệp mặc định. Xem danh sách trong templates/index.ts ("film", "classic").
  // Từng khách có thể được gán mẫu riêng ở trang /tao-link.
  template: "film",

  graduate: {
    name: "Nguyễn Minh Anh", // Tên người tốt nghiệp
    shortName: "Minh Anh", // Tên gọi thân mật (ký tên, lời mời)
    selfPronoun: "mình", // Cách xưng: mình / tớ / tui / em...
    degree: "Cử nhân Khoa học Máy tính",
    school: "Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM",
    classOf: "2026",
  },
  event: {
    title: "Lễ tốt nghiệp",
    start: "2027-01-16T08:30:00+07:00", // Giờ bắt đầu (giữ đuôi +07:00 cho giờ Việt Nam)
    durationMinutes: 180,
    city: "Sài Gòn", // In trên dấu bưu điện của phong bì
    venue: "Hội trường lớn, cơ sở Linh Trung",
    address: "P. Linh Trung, TP. Thủ Đức, TP.HCM",
    mapUrl: "", // Dán link Google Maps nếu có, để trống = tự tìm theo địa chỉ
  },

  // Lời mời ngắn ngay dưới tên khách. {guest} = cách gọi khách (anh, chị, hoặc tên)
  message:
    "Bốn năm, vô số đêm thức trắng và không ít gói mì. Ngày mình khoác áo cử nhân sẽ trọn vẹn hơn nhiều nếu có {guest} ở đó.",
  // Lá thư viết tay ở cuối thiệp
  letter:
    "Cảm ơn vì đã ở bên mình suốt những năm tháng sinh viên, từ những buổi học muộn tới những chuyến đi chẳng lên kế hoạch. Hẹn gặp nhau ở hội trường nha, nhớ cười thật tươi để mình chụp lại.",

  /* ẢNH: bỏ file vào public/photos/ rồi ghi đường dẫn ở đây, ví dụ "/photos/chan-dung.jpg".
     Để trống "" thì hiện khung ảnh tạm.
     position (tuỳ chọn) = phần ảnh được giữ khi cắt khung, ví dụ "50% 30%" để giữ phần trên. */
  photos: {
    portrait: { src: "/photos/test/p0282.jpg", position: "58% 40%" }, // Ảnh chính
    stamp: "/photos/test/p0277.jpg", // Ảnh nhỏ trên con tem của phong bì
    // Thứ tự = thứ tự trên dải phim. Mẫu "Cuộn phim" lấy 5 ảnh đầu làm bảng polaroid
    // (ảnh có wide: true chiếm cả hàng) và ảnh 6 đến 9 để trang trí hai bên trên máy tính.
    gallery: [
      { src: "/photos/test/p0281.jpg", caption: "Bên dòng suối" },
      { src: "/photos/test/p0414.jpg", caption: "Selfie mỗi sáng" },
      { src: "/photos/test/p0277.jpg", caption: "Góc sách cũ", wide: true },
      { src: "/photos/test/p0279.jpg", caption: "Một tối se lạnh" },
      { src: "/photos/test/p0361.jpg", caption: "Giữa biển người" },
      { src: "/photos/test/p0336.jpg", caption: "Nghĩ gì đó" },
      { src: "/photos/test/p0278.jpg", caption: "Cười lên nào" },
      { src: "/photos/test/p0327.jpg", caption: "Đi mua đồ" },
      { src: "/photos/test/p0282.jpg", caption: "Like cái nha" },
    ] as { src: string; caption: string; position?: string; wide?: boolean }[],
  },

  // Nút "Báo mình biết": link Zalo (https://zalo.me/09xxxxxxxx) hoặc Messenger (https://m.me/ten.facebook). Để trống = ẩn nút.
  contactUrl: "",
  contactLabel: "Báo mình biết",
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
