"use client";

import { useActionState } from "react";
import { login } from "../actions";
import s from "../generator.module.css";

export default function LoginForm({ configured }: { configured: boolean }) {
  const [error, action, pending] = useActionState(login, null);
  return (
    <>
      <header className={s.header}>
        <div>
          <h1>Đăng nhập admin</h1>
          <p>Khu này chỉ dành cho chủ thiệp: tạo link mời và sửa thông tin thiệp.</p>
        </div>
      </header>
      <main className={s.main}>
        <section className={s.section} style={{ maxWidth: 420 }}>
          {configured ? (
            <form action={action} style={{ display: "grid", gap: 14 }}>
              <label>
                Mật khẩu
                <input type="password" name="password" autoComplete="current-password" required autoFocus />
              </label>
              {error && (
                <p role="alert" style={{ color: "var(--red)", margin: 0 }}>
                  {error}
                </p>
              )}
              <button className={s.go} disabled={pending}>
                {pending ? "Đang kiểm tra..." : "Vào trang admin"}
              </button>
            </form>
          ) : (
            <p className={s.hint} style={{ margin: 0 }}>
              Chưa đặt mật khẩu. Vào Vercel, mở project, chọn Settings, Environment Variables, thêm biến <b>ADMIN_PASSWORD</b> (ít nhất 6 ký tự) rồi Redeploy.
            </p>
          )}
        </section>
      </main>
    </>
  );
}
