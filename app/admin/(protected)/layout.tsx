import { requireAdmin } from "@/lib/auth";
import { adminLang } from "@/lib/admin-lang";
import { invitePath } from "@/lib/owner";
import AdminNav from "./AdminNav";

// Every page in this group requires login
export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <>
      <AdminNav lang={await adminLang()} name={session.name} main={session.main} invite={invitePath(session.owner)} />
      {children}
    </>
  );
}
