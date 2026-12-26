-- ============================================================
-- X Suit Store — جدول الطلبات + سياسات الحماية
-- شغّل الملف ده كله مرة واحدة في Supabase → SQL Editor → New query → Run
-- ============================================================

create extension if not exists pgcrypto;

create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  order_code  text not null unique,
  name        text not null,
  phone       text not null,
  gov         text not null,
  address     text not null,
  notes       text,
  items       jsonb not null default '[]'::jsonb,
  subtotal    numeric(10,2) not null default 0,
  shipping    numeric(10,2) not null default 0,
  total       numeric(10,2) not null default 0,
  status      text not null default 'new'
              check (status in ('new','confirmed','shipped','delivered','canceled')),
  created_at  timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

-- الحماية على مستوى الصفوف
alter table public.orders enable row level security;

-- 1) أي زائر يقدر يضيف طلب، ومش يقدر يقرأ طلبات حد
drop policy if exists "public can create orders" on public.orders;
create policy "public can create orders" on public.orders
  for insert to anon, authenticated
  with check (
    char_length(name) between 2 and 80
    and phone ~ '^01[0125][0-9]{8}$'
    and char_length(address) between 5 and 400
    and total >= 0
  );

-- 2) الأدمن (مستخدم مسجل دخول) يقرأ كل الطلبات
drop policy if exists "admin can read orders" on public.orders;
create policy "admin can read orders" on public.orders
  for select to authenticated using (true);

-- 3) الأدمن يعدّل حالة الطلب
drop policy if exists "admin can update orders" on public.orders;
create policy "admin can update orders" on public.orders
  for update to authenticated using (true) with check (true);

-- 4) الأدمن يقدر يمسح (اختياري)
drop policy if exists "admin can delete orders" on public.orders;
create policy "admin can delete orders" on public.orders
  for delete to authenticated using (true);

-- ============================================================
-- بعد التشغيل:
-- Authentication → Users → Add user
--   الإيميل: xsuitstore.official@gmail.com
--   الباسورد: اللي نادي يختاره (Auto Confirm User = ON)
-- وبعدها admin.html بيدخل بيهم.
-- ============================================================
