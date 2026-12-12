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

-- RSVP: one answer per guest, updated when they change their mind.
create table if not exists public.rsvps (
  guest_id    text primary key references public.guests (id) on delete cascade,
  attending   boolean not null,
  companions  smallint not null default 0 check (companions between 0 and 10),
  updated_at  timestamptz not null default now()
);
alter table public.rsvps enable row level security;

-- Guestbook: messages show on the invite only after the admin approves them.
create table if not exists public.messages (
  id          bigint generated always as identity primary key,
  guest_id    text not null references public.guests (id) on delete cascade,
  prefix      text not null default '',        -- the guest's honorific and name when they wrote it
  name        text not null,
  body        text not null check (char_length(body) between 1 and 500),
  approved    boolean not null default false,
  created_at  timestamptz not null default now()
);
alter table public.messages enable row level security;
create index if not exists messages_created_at_idx on public.messages (created_at desc);
create index if not exists messages_guest_idx on public.messages (guest_id);

-- Opens: when each guest first and last opened their link, and how many times.
create table if not exists public.opens (
  guest_id    text primary key references public.guests (id) on delete cascade,
  first_at    timestamptz not null default now(),
  last_at     timestamptz not null default now(),
  count       integer not null default 1
);
alter table public.opens enable row level security;

-- Called by the server through /rest/v1/rpc/record_open: insert or bump in one statement.
create or replace function public.record_open(gid text) returns void
language sql as $$
  insert into public.opens (guest_id) values (gid)
  on conflict (guest_id) do update set last_at = now(), count = public.opens.count + 1;
$$;
revoke execute on function public.record_open(text) from public, anon, authenticated;
grant execute on function public.record_open(text) to service_role;

-- Check-in photos guests take on the day. The files live in a PRIVATE storage bucket: only the server can read them,
-- and the admin sees them through links that expire after a minute.
create table if not exists public.checkins (
  id          bigint generated always as identity primary key,
  guest_id    text not null references public.guests (id) on delete cascade,
  path        text not null unique,                -- file path inside the "checkins" bucket
  created_at  timestamptz not null default now()
);
alter table public.checkins enable row level security;
create index if not exists checkins_created_at_idx on public.checkins (created_at desc);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('checkins', 'checkins', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Accounts for friends (added by the owner at /admin/users). Each friend has their own invite at /<id>.
-- The owner (Thanh Duy) is not in this table: they log in with ADMIN_PASSWORD and their invite is "main".
create table if not exists public.accounts (
  id          text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,28}[a-z0-9]$' and id <> 'main'),
  name        text not null,
  pass        text not null,                   -- scrypt hash, never the password itself
  disabled    boolean not null default false,
  ver         integer not null default 1,      -- bumped on password change / lock: signs the account out everywhere
  created_at  timestamptz not null default now()
);
alter table public.accounts enable row level security;

-- Which invite each guest belongs to: 'main' = the owner's invite, otherwise an account id.
-- Guests created before accounts existed become the owner's.
alter table public.guests add column if not exists owner text not null default 'main';
create index if not exists guests_owner_created_idx on public.guests (owner, created_at desc);

-- Let the server's secret key (service_role) read and write these tables through the Data API.
-- New Supabase projects can be set to not expose new tables automatically; these grants make it work either way.
-- anon / authenticated get nothing, and RLS (no policies) still blocks them.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.guests, public.rsvps, public.messages, public.opens, public.checkins, public.accounts to service_role;
grant usage, select on all sequences in schema public to service_role;
