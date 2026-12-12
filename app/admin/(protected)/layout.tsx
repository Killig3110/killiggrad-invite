import { requireAdmin } from "@/lib/auth";
import { adminLang } from "@/lib/admin-lang";
import AdminNav from "./AdminNav";
import { invitePath } from "@/lib/invite-owner";

// Every page in this group requires login
export default async function Layout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  return (
    <>
      <AdminNav lang={await adminLang()} owner={me.role === "owner"} home={invitePath(me.id)} who={me.role === "owner" ? "" : me.name} />
      {children}
    </>
  );
}
