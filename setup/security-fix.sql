-- ============================================================
-- X-SUIT STORE — إغلاق الثغرات + جدول رسائل التواصل
-- شغّل الملف ده كله مرة واحدة في Supabase → SQL Editor → Run
-- (قبل ما تشغله: اعمل الخطوة ١ من لوحة Supabase، مش من هنا)
-- ============================================================
--
-- خطوة ١ (من اللوحة، مش SQL):
--   Authentication → Sign In / Providers → Email
--   اقفل خيار "Allow new users to sign up"
--   ده بيمنع أي حد يعمل حساب في المشروع ويقرا أو يمسح الطلبات.
--
-- ============================================================

-- خطوة ٢: سياسات الطلبات تبقى لحساب المتجر بس
alter table public.orders enable row level security;

drop policy if exists "admin can read orders"   on public.orders;
drop policy if exists "admin can update orders" on public.orders;
drop policy if exists "admin can delete orders" on public.orders;

create policy "store admin can read orders" on public.orders
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'xsuitstore.official@gmail.com');

create policy "store admin can update orders" on public.orders
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'xsuitstore.official@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'xsuitstore.official@gmail.com');

create policy "store admin can delete orders" on public.orders
  for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'xsuitstore.official@gmail.com');

-- الزائر يضيف طلب بس، ومش يقرا حاجة (سايبينها زي ما هي، بنعيد تأكيدها)
drop policy if exists "public can create orders" on public.orders;
create policy "public can create orders" on public.orders
  for insert to anon, authenticated
  with check (
    char_length(name) between 2 and 80
    and phone ~ '^01[0125][0-9]{8}$'
    and char_length(address) between 5 and 400
    and total >= 0
  );

-- خطوة ٣: جدول رسائل التواصل (بدل ما الرسالة تضيع في mailto)
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text not null,
  message    text not null,
  page       text,
  status     text not null default 'new' check (status in ('new','read','done')),
  created_at timestamptz not null default now()
);

create index if not exists messages_created_at_idx on public.messages (created_at desc);

alter table public.messages enable row level security;

drop policy if exists "public can send a message" on public.messages;
create policy "public can send a message" on public.messages
  for insert to anon, authenticated
  with check (
    char_length(name) between 2 and 80
    and phone ~ '^01[0125][0-9]{8}$'
    and char_length(message) between 5 and 2000
  );

drop policy if exists "store admin can read messages" on public.messages;
create policy "store admin can read messages" on public.messages
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'xsuitstore.official@gmail.com');

drop policy if exists "store admin can update messages" on public.messages;
create policy "store admin can update messages" on public.messages
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'xsuitstore.official@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'xsuitstore.official@gmail.com');

-- بعد التشغيل: جرّب فورم التواصل في الموقع، وبعدها شوف
--   Table Editor → messages
-- لو الرسالة ظهرت، يبقى تمام.
