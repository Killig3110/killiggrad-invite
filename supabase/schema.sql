-- KilligGrad: guest tables on Supabase (free tier).
-- Run once in Supabase > SQL Editor > New query > paste this whole file > Run.
-- Safe to run again (only creates what is missing).
--
-- Row Level Security is on with no policies: the public (anon/publishable) key can't read or write anything.
-- Only the site's server, using the secret / service_role key in SUPABASE_SECRET_KEY, can access the data.

create table if not exists public.guests (
  id          text primary key,                -- short random id, embedded in the guest link
  prefix      text not null default '',        -- how to address them: anh, chị, bạn...
  name        text not null,
  template    text not null default '',        -- per-guest template, empty = default
  lang        text not null default '',        -- language the invite opens in: '' (Vietnamese) or 'en'
  created_at  timestamptz not null default now()
);

alter table public.guests enable row level security;

create index if not exists guests_created_at_idx on public.guests (created_at desc);
