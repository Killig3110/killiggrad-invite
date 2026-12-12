-- KilligGrad: bảng lưu khách mời trên Supabase (gói miễn phí).
-- Chạy một lần trong Supabase > SQL Editor > New query > dán toàn bộ file này > Run.
-- Chạy lại nhiều lần cũng không sao (chỉ tạo khi chưa có).
--
-- Bật Row Level Security mà không tạo policy nào: khoá công khai (anon/publishable) không đọc ghi được gì.
-- Chỉ server của thiệp (dùng khoá secret / service_role trong biến SUPABASE_SECRET_KEY) mới truy cập được.

create table if not exists public.guests (
  id          text primary key,                -- mã ngắn ngẫu nhiên, nằm trong link của khách
  prefix      text not null default '',        -- danh xưng: anh, chị, bạn...
  name        text not null,
  template    text not null default '',        -- mẫu thiệp riêng, rỗng = mẫu mặc định
  created_at  timestamptz not null default now()
);

alter table public.guests enable row level security;

create index if not exists guests_created_at_idx on public.guests (created_at desc);
