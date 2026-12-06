-- Assam Bangiya Saraswat Math (ABSM) Supabase Schema
-- Run in the Supabase SQL Editor (https://supabase.com/dashboard)

create extension if not exists pgcrypto;

-- 1. Public Devotee Guestbook (visible messages from devotees & visitors worldwide)
create table if not exists public.devotee_guestbook (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  city_country text not null default 'India' check (char_length(trim(city_country)) between 2 and 80),
  message text not null check (char_length(trim(message)) between 4 and 400),
  approved boolean not null default true
);

alter table public.devotee_guestbook enable row level security;

drop policy if exists "Public can read approved guestbook entries" on public.devotee_guestbook;
create policy "Public can read approved guestbook entries"
  on public.devotee_guestbook
  for select
  to anon, authenticated
  using (approved = true);

drop policy if exists "Public can post guestbook entries" on public.devotee_guestbook;
create policy "Public can post guestbook entries"
  on public.devotee_guestbook
  for insert
  to anon, authenticated
  with check (
    approved = true
    and char_length(trim(name)) between 2 and 80
    and char_length(trim(city_country)) between 2 and 80
    and char_length(trim(message)) between 4 and 400
  );

-- 2. Private Seva, Donation Remittance & Aryadarpan Inquiries (write-only from public site)
create table if not exists public.seva_inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  email text not null check (char_length(trim(email)) between 5 and 160),
  country text not null default 'India' check (char_length(trim(country)) between 2 and 80),
  inquiry_type text not null check (
    inquiry_type in ('donation_receipt', 'aryadarpan_subscription', 'ashram_visit', 'book_order', 'general')
  ),
  reference_code text default '' check (char_length(reference_code) <= 80),
  amount_currency text default '' check (char_length(amount_currency) <= 40),
  message text not null check (char_length(trim(message)) between 4 and 1000)
);

alter table public.seva_inquiries enable row level security;

drop policy if exists "Public can submit seva inquiries" on public.seva_inquiries;
create policy "Public can submit seva inquiries"
  on public.seva_inquiries
  for insert
  to anon, authenticated
  with check (
    char_length(trim(full_name)) between 2 and 100
    and char_length(trim(email)) between 5 and 160
    and char_length(trim(message)) between 4 and 1000
  );

-- Seed initial authentic blessings (safe to re-run)
insert into public.devotee_guestbook (name, city_country, message)
select * from (
  values
    ('Anirban Goswami', 'Jorhat, Assam', 'Jayguru. Visited Kokilamukh Shanti Ashram during Maghi Purnima. Peaceful atmosphere along the Brahmaputra.'),
    ('Subhashree Chakraborty', 'Kolkata, India', 'Reading Yogiguru and Aryadarpan keeps our family connected to Thakur Nigamananda''s teachings.'),
    ('David & Priya Miller', 'London, United Kingdom', 'Grateful to find the English summaries of Swami Nigamananda''s four paths and ashram contacts in one place.')
) as seed(name, city_country, message)
where not exists (select 1 from public.devotee_guestbook limit 1);
