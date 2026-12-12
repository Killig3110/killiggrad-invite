import { requireAdmin } from "@/lib/auth";
import { adminLang } from "@/lib/admin-lang";
import { invitePath } from "@/lib/owner";
import { canStore, unreadForOwner } from "@/lib/store";
import AdminNav from "./AdminNav";
import { liveConfig } from "@/lib/live";
import { LiveProvider } from "@/lib/live-client";
import { adminTheme } from "@/lib/admin-theme";
import g from "../generator.module.css";

// Every page in this group requires login
export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const { pref, theme } = await adminTheme();
  const [unread, live] = canStore()
    ? await Promise.all([unreadForOwner(session.owner).catch(() => 0), liveConfig(session.owner, ["admin", "day", "wish"]).catch(() => null)])
    : [0, null];
  return (
    <LiveProvider config={live}>
      <div className={g.shell}>
        <AdminNav lang={await adminLang()} name={session.name} main={session.main} invite={invitePath(session.owner)} unread={unread} owner={session.owner} themePref={pref} themeNow={theme} />
        {children}
      </div>
    </LiveProvider>
  );
}
