-- Run this SQL in Supabase > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text not null,
  tour text not null,
  rating int not null check (rating between 1 and 5),
  review text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.reviews enable row level security;

-- Anyone can submit a review, but cannot choose its status.
drop policy if exists "Anyone can submit pending reviews" on public.reviews;
create policy "Anyone can submit pending reviews" on public.reviews
for insert to anon, authenticated
with check (status = 'pending');

-- Public visitors can only read approved reviews.
drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews" on public.reviews
for select to anon, authenticated
using (status = 'approved');

-- Admin identified by the authenticated Google email can read and moderate.
drop policy if exists "Admin can manage reviews" on public.reviews;
create policy "Admin can manage reviews" on public.reviews
for all to authenticated
using ((auth.jwt() ->> 'email') = 'ds0tourz@gmail.com')
with check ((auth.jwt() ->> 'email') = 'ds0tourz@gmail.com');

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text default '',
  created_at timestamptz not null default now()
);
alter table public.gallery enable row level security;

drop policy if exists "Public can read gallery" on public.gallery;
create policy "Public can read gallery" on public.gallery
for select to anon, authenticated using (true);

drop policy if exists "Admin can manage gallery rows" on public.gallery;
create policy "Admin can manage gallery rows" on public.gallery
for all to authenticated
using ((auth.jwt() ->> 'email') = 'ds0tourz@gmail.com')
with check ((auth.jwt() ->> 'email') = 'ds0tourz@gmail.com');

-- Create a PUBLIC storage bucket named gallery.
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view gallery files" on storage.objects;
create policy "Public can view gallery files" on storage.objects
for select to anon, authenticated using (bucket_id = 'gallery');

drop policy if exists "Admin can upload gallery files" on storage.objects;
create policy "Admin can upload gallery files" on storage.objects
for insert to authenticated
with check (bucket_id = 'gallery' and (auth.jwt() ->> 'email') = 'ds0tourz@gmail.com');

drop policy if exists "Admin can delete gallery files" on storage.objects;
create policy "Admin can delete gallery files" on storage.objects
for delete to authenticated
using (bucket_id = 'gallery' and (auth.jwt() ->> 'email') = 'ds0tourz@gmail.com');
