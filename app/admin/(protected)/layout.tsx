import { requireAdmin } from "@/lib/auth";
import AdminNav from "./AdminNav";

// Every page in this group requires login
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}
