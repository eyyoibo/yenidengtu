-- GTÜ Döngü Pazarı - tek seferlik Supabase kurulum dosyası
create extension if not exists "pgcrypto";

create table if not exists public.settings (
  id integer primary key default 1,
  active_term text not null default '2026 Kış Pazarı',
  event_title text not null default 'GTÜ Döngü Pazarı',
  monthly_scholarship_tl numeric not null default 3000,
  methodology_note text not null default 'Çevresel tasarruf değerleri ortalama literatür verilerine göre yaklaşık hesaplanmıştır.'
);

insert into public.settings (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  price_band integer not null,
  weight_gr integer not null,
  water_lt integer not null,
  co2_kg numeric not null,
  description text,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  term_name text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  quantity integer not null default 1 check (quantity > 0),
  total_price numeric not null,
  created_at timestamptz not null default now()
);

insert into public.categories (slug, name, price_band, weight_gr, water_lt, co2_kg, description)
values
  ('kot-pantolon', 'Kot Pantolon', 100, 700, 7500, 20, 'İkinci el kot pantolonu yeniden kullanarak su ve karbon tüketimini azaltın.'),
  ('kumas-pantolon', 'Kumaş Pantolon', 100, 450, 4200, 12, 'İkinci el kumaş pantolonu yeniden kullanarak doğal kaynaklardan tasarruf edin.'),
  ('keten-gomlek', 'Keten Gömlek', 50, 250, 2700, 7, 'İkinci el keten gömleği yeniden kullanarak çevresel etkisini azaltın.'),
  ('0-200-sayfa-kitap', '0-200 Sayfa Kitap', 20, 300, 300, 1.2, 'Kitabı yeniden kullanarak kağıt, su ve karbon kaynaklarının tüketimini önleyin.'),
  ('200-500-sayfa-kitap', '200-500 Sayfa Kitap', 50, 650, 650, 2.5, 'Kitabı yeniden kullanarak kağıt, su ve karbon kaynaklarının tüketimini önleyin.')
on conflict (slug) do nothing;

alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.sales enable row level security;

drop policy if exists "public read settings" on public.settings;
create policy "public read settings" on public.settings
  for select to anon, authenticated using (true);
drop policy if exists "authenticated write settings" on public.settings;
create policy "authenticated write settings" on public.settings
  for all to authenticated using (true) with check (true);

drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories
  for select to anon, authenticated using (true);
drop policy if exists "authenticated write categories" on public.categories;
create policy "authenticated write categories" on public.categories
  for all to authenticated using (true) with check (true);

drop policy if exists "public read sales" on public.sales;
create policy "public read sales" on public.sales
  for select to anon, authenticated using (true);
drop policy if exists "authenticated write sales" on public.sales;
create policy "authenticated write sales" on public.sales
  for all to authenticated using (true) with check (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sales'
  ) then
    alter publication supabase_realtime add table public.sales;
  end;
end $$;

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "public read product images" on storage.objects;
create policy "public read product images" on storage.objects
  for select to anon, authenticated using (bucket_id = 'product-images');

drop policy if exists "authenticated upload product images" on storage.objects;
create policy "authenticated upload product images" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images');

drop policy if exists "authenticated update product images" on storage.objects;
create policy "authenticated update product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "authenticated delete product images" on storage.objects;
create policy "authenticated delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images');
