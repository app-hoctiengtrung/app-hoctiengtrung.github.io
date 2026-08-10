-- Chạy trong Supabase SQL Editor (project app-tiengtrung)
-- Cấu trúc đơn giản: Cấp (game_levels) -> Bài (game_units) -> Từ vựng (game_vocab)
-- Không có Lớp/Môn nhiều tầng như bên tiếng Anh vì app này chỉ có 1 "môn" (tiếng Trung).

create extension if not exists pgcrypto;

create table if not exists game_levels (
  id text primary key,
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table game_levels disable row level security;

create table if not exists game_units (
  id text primary key,
  level_id text not null references game_levels(id) on delete cascade,
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table game_units disable row level security;

create table if not exists game_vocab (
  id uuid primary key default gen_random_uuid(),
  unit_id text not null references game_units(id) on delete cascade,
  sort_order int not null default 0,
  emoji text,
  image_url text,
  word_zh text not null,
  pinyin text,
  meaning_vi text not null,
  audio_zh_url text,
  audio_vi_url text,
  created_at timestamptz not null default now()
);

alter table game_vocab disable row level security;

-- Nếu 3 lệnh "alter table ... disable row level security" ở trên báo lỗi 42501,
-- chạy lại riêng từng dòng đó trong 1 query mới (lỗi hay gặp ở project Supabase mới tạo).

-- Seed dữ liệu khởi đầu
insert into game_levels (id, name, sort_order) values
  ('l0', 'Nhập môn - Bảng chữ cái Pinyin', 0),
  ('l1', 'Sơ cấp 1', 1)
on conflict (id) do nothing;

insert into game_units (id, level_id, name, sort_order) values
  ('u0_1', 'l0', 'Thanh mẫu & vận mẫu cơ bản', 0),
  ('u0_2', 'l0', '4 thanh điệu', 1),
  ('u1_1', 'l1', 'Bài 1 - Chào hỏi', 0)
on conflict (id) do nothing;

-- Sau khi chạy xong, vào Storage > New bucket:
--   Tên bucket: vocab-audio
--   Public bucket: BẬT (để phát audio trực tiếp bằng public URL)
--   Tên bucket: vocab-images
--   Public bucket: BẬT (dùng cho ảnh minh họa từ vựng nếu cần)
