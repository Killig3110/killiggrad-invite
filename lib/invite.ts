/* =========================================================
   THÔNG TIN THIỆP MỜI MẶC ĐỊNH. Bình thường sửa ở /admin/thong-tin; file này chỉ dùng khi chưa lưu gì ở đó.
   Họ tên, ngày giờ bên dưới còn TẠM. Ảnh đang dùng bộ test (public/photos/test/).
   ========================================================= */
export const invite = {
  // Mẫu thiệp mặc định: "film", "nhatky", "bao", "mixtape" (lib/templates-meta.ts).
  // Từng khách có thể được gán mẫu riêng ở trang /admin.
  template: "film",

  graduate: {
    name: "Phát", // Tên người tốt nghiệp (TẠM: chờ họ tên đầy đủ, sửa ở /admin/thong-tin)
    shortName: "Phát", // Tên gọi thân mật (ký tên, lời mời)
    selfPronoun: "tui", // Cách xưng: mình / tớ / tui / em...
    degree: "Ngành Công nghệ thông tin", // Lớp 22110CLST
    school: "Trường ĐH Công nghệ Kỹ thuật TP.HCM (HCMUTE)",
    classOf: "2026",
  },
  event: {
    title: "Lễ tốt nghiệp",
    start: "2027-01-08T08:00:00+07:00", // TẠM: trường chưa có lịch. Giờ bắt đầu (giữ đuôi +07:00 cho giờ Việt Nam)
    durationMinutes: 180,
    city: "Sài Gòn", // In trên dấu bưu điện của phong bì
    venue: "Trường ĐH Công nghệ Kỹ thuật TP.HCM",
    address: "01 Võ Văn Ngân, Thủ Đức, TP.HCM",
    mapUrl: "", // Dán link Google Maps nếu có, để trống = tự tìm theo địa chỉ
  },

  // Lời mời ngắn ngay dưới tên khách. {guest} = cách gọi khách (anh, chị, hoặc tên)
  message:
    "Bốn năm, vô số đêm chạy deadline và không ít gói mì. Ngày tui khoác áo tốt nghiệp sẽ trọn vẹn hơn nhiều nếu có {guest} ở đó.",
  // Lá thư viết tay ở cuối thiệp
  letter:
    "Cuộc đời không có lần sau, nên là hãy thương mình nhiều hơn một chút và trân trọng những người còn ở bên cạnh, bạn nhé! Cảm ơn {guest} vì đã ở bên tui suốt những năm tháng sinh viên. Hẹn gặp ở trường nha, nhớ cười thật tươi để tui chụp lại.",

  /* ẢNH: bỏ file vào public/photos/ rồi ghi đường dẫn ở đây, ví dụ "/photos/chan-dung.jpg".
     Để trống "" thì hiện khung ảnh tạm.
     position (tuỳ chọn) = phần ảnh được giữ khi cắt khung, ví dụ "50% 30%" để giữ phần trên. */
  photos: {
    portrait: { src: "/photos/chan-dung-tot-nghiep.jpg", position: "50% 30%" }, // Ảnh chính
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
  contactLabel: "Báo tui biết",
  // Cách gọi khi link không có tên khách
  fallbackGuest: "bạn",
  // Tin nhắn gợi ý ở trang tạo link. {guest} = danh xưng + tên, {call} = danh xưng (hoặc tên), {link} = đường link
  shareTemplate: "Gửi {guest}, mời {call} đến chung vui ngày tốt nghiệp của tui nha 🎓 {link}",
};

export type Invite = typeof invite;

export function initials(name: string) {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (!w.length) return "";
  return (w.length > 1 ? w[w.length - 2][0] + w[w.length - 1][0] : w[0][0]).toUpperCase();
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
