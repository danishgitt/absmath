# Supabase Setup for ABS Math Portal

The website includes ready-to-run PostgreSQL tables and Row Level Security (RLS) policies in `supabase/schema.sql`, wired to the Devotee Guestbook (`/contact`), Seva & Donation Intimation Form (`/donate`), and Book/Aryadarpan Inquiry Form (`/media`).

## 1. Create the tables in Supabase
1. Open your Supabase project dashboard and go to **SQL Editor**.
2. Paste the contents of `supabase/schema.sql` and click **Run**.

## 2. Add environment variables in Vercel
In your Vercel project settings (**Settings -> Environment Variables**), add:
- `SUPABASE_URL` = your project URL (for example `https://xyzcompany.supabase.co`)
- `SUPABASE_ANON_KEY` = your project public `anon` key

Redeploy once on Vercel (`vercel --prod` or via GitHub push). The `/api/config` serverless endpoint exposes only these two public client values (`SUPABASE_URL` and `SUPABASE_ANON_KEY`), while RLS prevents unauthorized reads of private inquiry records.
