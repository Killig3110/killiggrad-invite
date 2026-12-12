import { requireAdmin } from "@/lib/auth";
import { adminLang } from "@/lib/admin-lang";
import AdminNav from "./AdminNav";

// Every page in this group requires login
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <AdminNav lang={await adminLang()} />
      {children}
    </>
  );
}
