-- Run this in Supabase > SQL Editor after creating a project.
create extension if not exists pgcrypto;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 70),
  country text default '',
  tour text default '',
  rating int not null check (rating between 1 and 5),
  review text not null check (char_length(review) between 1 and 1200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.reviews enable row level security;
-- Visitors can submit reviews, but cannot read pending/rejected reviews or update them.
drop policy if exists "Anyone can submit a review" on public.reviews;
create policy "Anyone can submit a review" on public.reviews for insert to anon, authenticated with check (status = 'pending');
drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews" on public.reviews for select to anon, authenticated using (status = 'approved');
-- Signed-in admin can manage every review. The email restriction is enforced by the admin app;
-- for stronger production security, also restrict admin access with a Supabase custom claim / server-side role.
drop policy if exists "Authenticated users can manage reviews" on public.reviews;
create policy "Authenticated users can manage reviews" on public.reviews for all to authenticated using (auth.jwt() ->> 'email' = 'ds0tourz@gmail.com') with check (auth.jwt() ->> 'email' = 'ds0tourz@gmail.com');

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('gallery','gallery',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=10485760, allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Public can view gallery photos" on storage.objects;
create policy "Public can view gallery photos" on storage.objects for select to anon, authenticated using (bucket_id='gallery');
drop policy if exists "DS Tours admin can upload gallery photos" on storage.objects;
create policy "DS Tours admin can upload gallery photos" on storage.objects for insert to authenticated with check (bucket_id='gallery' and auth.jwt() ->> 'email' = 'ds0tourz@gmail.com');
drop policy if exists "DS Tours admin can delete gallery photos" on storage.objects;
create policy "DS Tours admin can delete gallery photos" on storage.objects for delete to authenticated using (bucket_id='gallery' and auth.jwt() ->> 'email' = 'ds0tourz@gmail.com');

-- Editable tour packages for the admin dashboard.
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default '',
  description text not null default '',
  image_url text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.packages enable row level security;
drop policy if exists "Public can view active packages" on public.packages;
create policy "Public can view active packages" on public.packages for select to anon, authenticated using (active=true);
drop policy if exists "DS Tours admin can manage packages" on public.packages;
create policy "DS Tours admin can manage packages" on public.packages for all to authenticated using (auth.jwt() ->> 'email' = 'ds0tourz@gmail.com') with check (auth.jwt() ->> 'email' = 'ds0tourz@gmail.com');
insert into public.packages (title,category,description,image_url) values
('Cultural Discovery','ANCIENT CITIES · HERITAGE','Explore Sigiriya, Dambulla, Kandy and the stories behind Sri Lanka’s rich heritage.','https://images.unsplash.com/photo-1588258524675-c1c2e4b7b5b1?auto=format&fit=crop&w=1000&q=80'),
('Hill Country Escape','TEA COUNTRY · SCENIC ROUTES','Enjoy Nuwara Eliya, Ella, waterfalls, tea landscapes and breathtaking mountain views.','https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80'),
('Coastal Gateway','BEACHES · SOUTHERN COAST','Discover Galle, Mirissa, Unawatuna and the island’s beautiful southern coastline.','https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1000&q=80')
where not exists (select 1 from public.packages);
