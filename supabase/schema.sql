-- ============================================================
-- C4SINO — leads table
-- Run this in the Supabase SQL editor after creating your project.
-- ============================================================

create table if not exists public.leads (
  id          bigint generated always as identity primary key,
  name        text not null,
  email       text not null,
  phone       text not null,
  source      text default 'landing',
  created_at  timestamptz not null default now()
);

-- Row Level Security: lock the table down, then allow ONLY
-- anonymous INSERTs from the website. No one can read the data
-- with the public (anon) key — you read it from the Supabase
-- dashboard (Table editor) or with the service_role key.
alter table public.leads enable row level security;

create policy "anon can insert leads"
  on public.leads
  for insert
  to anon
  with check (true);

-- (No SELECT/UPDATE/DELETE policy for anon = the public site
--  can submit, but cannot read, change, or delete any lead.)

-- Optional: speed up lookups by email
create index if not exists leads_email_idx on public.leads (email);
create index if not exists leads_created_idx on public.leads (created_at desc);
