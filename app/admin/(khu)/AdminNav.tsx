"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "../actions";
import s from "../generator.module.css";

const items = [
  { href: "/admin", label: "Tạo link" },
  { href: "/admin/thong-tin", label: "Thông tin thiệp" },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className={s.nav} aria-label="Khu admin">
      <div>
        <span className={s.brand}>Admin thiệp</span>
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={path === i.href ? "page" : undefined}>
            {i.label}
          </Link>
        ))}
        <a href="/" target="_blank" rel="noopener">
          Xem thiệp ↗
        </a>
        <form action={logout}>
          <button type="submit">Đăng xuất</button>
        </form>
      </div>
    </nav>
  );
}
