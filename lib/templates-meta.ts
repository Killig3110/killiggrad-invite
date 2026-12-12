/* Name, description and colour swatch of each template (without the component),
   used in the browser: link generator and the "Change template" sheet. This order is also the rotation order. */
export const templateOptions = [
  { id: "film", label: "Cuộn phim", desc: "Phong bì kraft, dải phim chạy, polaroid, vé mời", labelEn: "Film roll", descEn: "Kraft envelope, rolling film strip, polaroids, ticket", swatch: "linear-gradient(135deg,#efe5d3 55%,#a8402c 55% 70%,#181412 70%)" },
  { id: "diary", label: "Nhật ký", desc: "Giấy ô li, ảnh cắt dán, sticker, giấy note", labelEn: "Diary", descEn: "Ruled paper, cut-out photos, stickers, sticky notes", swatch: "linear-gradient(135deg,#fbfaf5 50%,#2f5bd3 50% 66%,#ffe27a 66%)" },
  { id: "mixtape", label: "Mixtape", desc: "Băng cassette 90s, tracklist, khung băng hình VHS", labelEn: "Mixtape", descEn: "90s cassette, tracklist, VHS frame", swatch: "linear-gradient(#e8692c 0 33%,#e8b13a 33% 66%,#1f6f6b 66%)" },
  { id: "terminal", label: "Terminal", desc: "Cửa sổ dòng lệnh, git log bốn năm, chất dân IT", labelEn: "Terminal", descEn: "Command line window, four years of git log, for techies", swatch: "linear-gradient(135deg,#11161d 60%,#5af78e 60% 72%,#57c7ff 72%)" },
  { id: "boarding", label: "Vé máy bay", desc: "Thẻ lên tàu bay có tên khách, bảng giờ bay, bưu thiếp", labelEn: "Boarding pass", descEn: "Boarding pass with the guest's name, flight board, postcard", swatch: "linear-gradient(135deg,#9fcdeb 50%,#fffdf8 50% 72%,#14284b 72%)" },
  { id: "schoolyard", label: "Sân trường", desc: "Mùa hoa phượng, nắng vàng, trời xanh, lưu bút", labelEn: "Schoolyard", descEn: "Flame tree season, golden sun, blue sky, yearbook", swatch: "linear-gradient(135deg,#5fc3ff 50%,#ffc531 50% 70%,#ef4a2b 70%)" },
  { id: "timetable", label: "Thời khoá biểu", desc: "Nhãn vở có tên khách, thời khoá biểu, học bạ, lời phê", labelEn: "Timetable", descEn: "Notebook label with the guest's name, timetable, report card", swatch: "linear-gradient(135deg,#ddd5ff 40%,#3a6ff7 40% 58%,#fff1a8 58% 78%,#e63946 78%)" },
  { id: "cute", label: "Dễ thương", desc: "Màu kẹo pastel, gà con đội mũ, mở hộp quà", labelEn: "Cute", descEn: "Pastel candy colours, chick in a cap, a gift box to open", swatch: "linear-gradient(135deg,#ffd6e3 45%,#ffe17a 45% 65%,#a8e6cf 65%)" },
  { id: "trailer", label: "Trailer phim", desc: "Teaser điện ảnh đen trắng, lịch chiếu, khách mời đặc biệt, danh đề", labelEn: "Movie trailer", descEn: "Black and white film teaser, showtimes, special guest, end credits", swatch: "linear-gradient(135deg,#0b0b0b 55%,#e9c46a 55% 68%,#6b6b6b 68%)" },
  { id: "viewfinder", label: "Ống kính", desc: "Khung ngắm máy ảnh, REC, thông số chụp, bản in thử", labelEn: "Viewfinder", descEn: "Camera viewfinder, REC, shot settings, contact sheet", swatch: "linear-gradient(135deg,#0c0c0c 55%,#ff3b30 55% 68%,#b6ff3b 68%)" },
  { id: "neon", label: "Đêm neon", desc: "Biển đèn neon hồng xanh, khung ảnh phát sáng, đêm phố", labelEn: "Neon night", descEn: "Pink and cyan neon signs, glowing photo frame, city night", swatch: "linear-gradient(135deg,#0d0820 50%,#ff4fb8 50% 68%,#38f2ff 68%)" },
];

/** Label and description of a template option in the given language. */
export const optionText = (o: (typeof templateOptions)[number], lang: "vi" | "en") =>
  lang === "en" ? { label: o.labelEn, desc: o.descEn } : { label: o.label, desc: o.desc };

/** Old template ids (still inside links already sent to guests) mapped to the current ids. */
const LEGACY_IDS: Record<string, string> = { nhatky: "diary", chuyenbay: "boarding", santruong: "schoolyard", tkb: "timetable", dethuong: "cute" };

export const normalizeTemplateId = (id: string | undefined) => (id ? (LEGACY_IDS[id] ?? id) : id);
