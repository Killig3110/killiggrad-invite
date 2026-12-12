import { redirect } from "next/navigation";

// Trang tạo link đã chuyển vào khu admin (cần đăng nhập)
export default function Page() {
  redirect("/admin");
}
