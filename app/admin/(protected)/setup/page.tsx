/* Main admin only: is everything set up on Vercel and Supabase? Shows yes/no per variable, never a value. */
import { adminLang } from "@/lib/admin-lang";
import { requireMain } from "@/lib/auth";
import { runSetupCheck, type Check } from "@/lib/setup-check";
import g from "../../generator.module.css";
import s from "./setup.module.css";

export const dynamic = "force-dynamic";

const text = {
  vi: {
    title: "Kiểm tra cài đặt",
    intro: "Xem Vercel đã có đủ biến môi trường chưa và Supabase có trả lời không. Trang này chỉ báo có hay không, không hiện giá trị.",
    site: (u: string) => `Địa chỉ web đang dùng: ${u}`,
    state: { ok: "Đã có", missing: "Chưa đặt", bad: "Chưa đúng", optional: "Không bắt buộc" },
    what: {
      ADMIN_PASSWORD: "Mật khẩu quản trị chính, ít nhất 16 ký tự.",
      SESSION_SECRET: "Khoá phiên đăng nhập, chuỗi ngẫu nhiên ít nhất 32 ký tự.",
      GUEST_LINK_SECRET: "Khoá ký link khách, chuỗi ngẫu nhiên ít nhất 32 ký tự, khác SESSION_SECRET.",
      SUPABASE_URL: "Địa chỉ project Supabase, dạng https://<ref>.supabase.co.",
      SUPABASE_SECRET_KEY: "Secret key sb_secret_... của Supabase.",
      supabase: "Supabase có đủ bảng và cột mới (đã chạy file supabase/schema.sql bản mới nhất).",
      BLOB_READ_WRITE_TOKEN: "Kho ảnh Vercel Blob đã nối vào project (để lưu thiệp và ảnh).",
      SUPABASE_PUBLISHABLE_KEY: "Khoá công khai sb_publishable_... để chat, lời chúc, ảnh hiện ngay lập tức. Không có thì trang tự kiểm tra mỗi 5–30 giây.",
      CRON_SECRET: "Để Vercel tự xoá hẳn tài khoản hết hạn 3 ngày mỗi ngày. Không có thì xoá khi bạn mở trang Tài khoản.",
      ACCOUNT_REQUEST_EMAIL: "Email nhận yêu cầu xin tài khoản từ trang chủ. Không đặt thì dùng email mặc định.",
      NEXT_PUBLIC_SITE_URL: "Chỉ cần khi dùng tên miền riêng.",
    } as Record<string, string>,
    causes: {
      noTables: "Thiếu bảng hoặc cột: chạy lại toàn bộ supabase/schema.sql trong SQL Editor.",
      noGrants: "Thiếu quyền: chạy lại toàn bộ supabase/schema.sql (cuối file có phần cấp quyền).",
      supabaseAuth: "Supabase từ chối khoá: dán lại secret key sb_secret_..., rồi Redeploy.",
      supabaseDown: "Không gọi được Supabase: project có thể đang tạm dừng (bấm Restore trong Supabase).",
      storeFailed: "Supabase báo lỗi khác, chi tiết ở dưới. Gửi dòng lỗi này cho Claude nếu chưa rõ cách sửa.",
    } as Record<string, string>,
    after: "Đổi biến trên Vercel xong phải bấm Redeploy thì mới có hiệu lực.",
    allGood: "Mọi thứ bắt buộc đã sẵn sàng.",
    needWork: (n: number) => `Còn ${n} mục bắt buộc cần sửa.`,
  },
  en: {
    title: "Setup check",
    intro: "Whether Vercel has every environment variable and whether Supabase answers. Only yes or no is shown, never a value.",
    site: (u: string) => `Site address in use: ${u}`,
    state: { ok: "Set", missing: "Not set", bad: "Not right", optional: "Optional" },
    what: {
      ADMIN_PASSWORD: "Main admin password, at least 16 characters.",
      SESSION_SECRET: "Login session key, a random string of at least 32 characters.",
      GUEST_LINK_SECRET: "Guest link signing key, at least 32 random characters, different from SESSION_SECRET.",
      SUPABASE_URL: "Supabase project address, https://<ref>.supabase.co.",
      SUPABASE_SECRET_KEY: "Supabase secret key sb_secret_....",
      supabase: "Supabase has every table and new column (the latest supabase/schema.sql was run).",
      BLOB_READ_WRITE_TOKEN: "A Vercel Blob store is connected (saves the invite and photos).",
      SUPABASE_PUBLISHABLE_KEY: "Public key sb_publishable_... so chat, wishes and photos show up instantly. Without it pages check every 5–30 seconds.",
      CRON_SECRET: "Lets Vercel purge accounts past their 3 days every day. Without it they are purged when you open Accounts.",
      ACCOUNT_REQUEST_EMAIL: "Where account requests from the home page go. Defaults to the built-in address.",
      NEXT_PUBLIC_SITE_URL: "Only needed with a custom domain.",
    } as Record<string, string>,
    causes: {
      noTables: "Missing tables or columns: run the whole supabase/schema.sql again in the SQL Editor.",
      noGrants: "Missing permissions: run the whole supabase/schema.sql again (the grants are at the end).",
      supabaseAuth: "Supabase refused the key: paste the sb_secret_... key again, then Redeploy.",
      supabaseDown: "Supabase can't be reached: the project may be paused (press Restore in Supabase).",
      storeFailed: "Supabase returned another error, details below. Send these lines to Claude if the fix isn't clear.",
    } as Record<string, string>,
    after: "Changes to Vercel variables only apply after a Redeploy.",
    allGood: "Everything required is ready.",
    needWork: (n: number) => `${n} required item(s) to fix.`,
  },
};

export default async function Page() {
  await requireMain();
  const [lang, { checks, site }] = await Promise.all([adminLang(), runSetupCheck()]);
  const t = text[lang];
  const todo = checks.filter((c: Check) => c.state === "missing" || c.state === "bad").length;
  return (
    <>
      <header className={g.header}>
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
      </header>
      <main className={g.main}>
        <section className={g.section}>
          <p className={`${s.sum} ${todo ? s.bad : s.ok}`}>{todo ? t.needWork(todo) : t.allGood}</p>
          <ul className={s.list}>
            {checks.map((c) => (
              <li key={c.key} className={s.item}>
                <span className={`${s.dot} ${s[c.state]}`} aria-hidden />
                <div>
                  <p className={s.top}>
                    <code>{c.key === "supabase" ? "Supabase" : c.key}</code>
                    <b className={s[c.state]}>{t.state[c.state]}</b>
                  </p>
                  <p className={s.what}>{t.what[c.key]}</p>
                  {c.code && <p className={s.cause}>{t.causes[c.code] ?? c.code}</p>}
                  {c.detail && <pre className={s.detail}>{c.detail}</pre>}
                </div>
              </li>
            ))}
          </ul>
          <p className={g.hint} style={{ margin: "14px 0 0" }}>
            {t.site(site)} {t.after}
          </p>
        </section>
      </main>
    </>
  );
}
