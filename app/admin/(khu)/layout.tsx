import { requireAdmin } from "@/lib/auth";
import AdminNav from "./AdminNav";

// Mọi trang trong nhóm này cần đăng nhập
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}
