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

-- Friend accounts, made by the main admin at /admin/users. Each one owns the invite at /<username>.
-- password_hash is scrypt with a random salt; the plain password is never stored. The main admin isn't in this
-- table: they log in with ADMIN_PASSWORD.
create table if not exists public.accounts (
  username       text primary key check (username ~ '^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$'),
  display_name   text not null default '',
  password_hash  text not null,
  disabled       boolean not null default false,
  created_at     timestamptz not null default now()
);
alter table public.accounts enable row level security;
-- Delete with 3 days to restore: set when the main admin presses Delete; the account is closed at once and purged
-- (with all its data and photos) after this time by lib/purge.ts.
alter table public.accounts add column if not exists delete_at timestamptz;
-- One login per kind of device: {"phone": {"sid","at","ua"}, "computer": {...}}. A new login on the same kind of
-- device replaces the entry, which signs the older device out (lib/auth.ts).
alter table public.accounts add column if not exists sessions jsonb not null default '{}'::jsonb;

-- Whose invite each row belongs to: 'main' (the main admin, the invite at /) or a friend's username.
-- Rows from before accounts existed become 'main'.
alter table public.guests   add column if not exists owner text not null default 'main';
alter table public.rsvps    add column if not exists owner text not null default 'main';
alter table public.messages add column if not exists owner text not null default 'main';
alter table public.opens    add column if not exists owner text not null default 'main';
alter table public.checkins add column if not exists owner text not null default 'main';
-- Link version: "Revoke link" in the admin raises it, so a link already sent stops working (a new one is made).
alter table public.guests   add column if not exists link_v integer not null default 1;
-- When the owner marked the guest as sent (the "sent" circle in the guest list), so it syncs across devices; null = not yet.
alter table public.guests   add column if not exists sent_at timestamptz;
-- Open links (one link posted for many people): '*' marks the open link itself; a person who answered through it is
-- a guest of their own whose via = the open link's id; '' = an ordinary guest.
alter table public.guests   add column if not exists via text not null default '';
create index if not exists guests_owner_idx   on public.guests (owner, created_at desc);
create index if not exists rsvps_owner_idx    on public.rsvps (owner);
create index if not exists messages_owner_idx on public.messages (owner, created_at desc);
create index if not exists opens_owner_idx    on public.opens (owner);
create index if not exists checkins_owner_idx on public.checkins (owner, created_at desc);

-- Called by the server through /rest/v1/rpc/record_open: insert or bump in one statement (copies the guest's owner).
create or replace function public.record_open(gid text) returns void
language sql set search_path = public, pg_temp as $$
  insert into public.opens (guest_id, owner) select id, owner from public.guests where id = gid
  on conflict (guest_id) do update set last_at = now(), count = public.opens.count + 1;
$$;
revoke execute on function public.record_open(text) from public, anon, authenticated;
grant execute on function public.record_open(text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('checkins', 'checkins', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Let the server's secret key (service_role) read and write these tables through the Data API.
-- New Supabase projects can be set to not expose new tables automatically; these grants make it work either way.
-- anon / authenticated get nothing, and RLS (no policies) still blocks them.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.guests, public.rsvps, public.messages, public.opens, public.checkins, public.accounts to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------- Ceremony day ----------

-- Check-in photos: a caption, whether the guest wants it on the shared photo wall, and whether the owner approved it there.
alter table public.checkins add column if not exists caption  text    not null default '' check (char_length(caption) <= 140);
alter table public.checkins add column if not exists shared   boolean not null default false;
alter table public.checkins add column if not exists approved boolean not null default false;

-- "I'm at ...": where each guest (who = guest id) or the owner (who = '@owner') is during the ceremony.
-- spot = a meeting spot id from the invite content, or 'way' (on the way) / 'left' (gone home).
create table if not exists public.presence (
  owner       text not null,
  who         text not null,
  spot        text not null default '',
  updated_at  timestamptz not null default now(),
  primary key (owner, who)
);
alter table public.presence enable row level security;

-- Private chat between each guest and the owner of the invite.
create table if not exists public.chats (
  id          bigint generated always as identity primary key,
  guest_id    text not null references public.guests (id) on delete cascade,
  owner       text not null,
  from_owner  boolean not null default false,
  body        text not null check (char_length(body) between 1 and 500),
  seen        boolean not null default false,          -- read by the other side
  created_at  timestamptz not null default now()
);
alter table public.chats enable row level security;
create index if not exists chats_owner_idx on public.chats (owner, created_at desc);
create index if not exists chats_guest_idx on public.chats (guest_id, id);

grant select, insert, update, delete on public.presence, public.chats to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------- Live updates (Supabase Realtime) ----------
-- When a guest writes a wish, a chat message, a check-in photo or "I'm at...", the site's server sends a tiny signal
-- on a Realtime Broadcast channel (lib/live.ts). Open pages listening on it fetch the new data at once through the
-- server (the signal carries no names or text). Pages fall back to checking every few seconds if Realtime is down.
-- Channel names are unguessable: a hash of this random salt (readable only by the server) with the invite's owner,
-- the kind of update and, for chat, the guest's id.
create table if not exists public.rt_salt (
  id    smallint primary key default 1 check (id = 1),
  salt  text not null default md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text)
);
alter table public.rt_salt enable row level security;
insert into public.rt_salt (id) values (1) on conflict (id) do nothing;
grant select on public.rt_salt to service_role;

-- ---------- Login security ----------
-- Wrong-password counter shared by every server (Vercel runs several), so the limit holds: key = 'ip:<hash>' or
-- 'user:<username>'. lib/login-guard.ts blocks a key for the rest of its 15-minute window after too many misses.
create table if not exists public.login_fails (
  key    text primary key,
  count  integer not null default 0,
  until  timestamptz not null
);
alter table public.login_fails enable row level security;

-- Count one miss in one statement (a new window starts when the old one has ended). Returns the count so far.
create or replace function public.login_fail(k text, window_seconds integer) returns integer
language sql set search_path = public, pg_temp as $$
  insert into public.login_fails as f (key, count, until) values (k, 1, now() + make_interval(secs => window_seconds))
  on conflict (key) do update set
    count = case when f.until < now() then 1 else f.count + 1 end,
    until = case when f.until < now() then now() + make_interval(secs => window_seconds) else f.until end
  returning count;
$$;
revoke execute on function public.login_fail(text, integer) from public, anon, authenticated;
grant execute on function public.login_fail(text, integer) to service_role;

-- Main admin logins (friends' are in accounts.sessions). Every request checks its row, so logging out, or
-- "Sign out other devices", ends a session at once even if its cookie was copied.
create table if not exists public.admin_sessions (
  sid         text primary key,
  ua          text not null default '',
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null
);
alter table public.admin_sessions enable row level security;

grant select, insert, update, delete on public.login_fails, public.admin_sessions to service_role;

-- ---------- Push notifications for the admin (Web Push) ----------
-- One row per browser / phone where the owner turned notifications on (lib/push.ts). endpoint, p256dh and auth come
-- from the browser's PushSubscription; rows the push service reports as gone (404/410) are deleted.
create table if not exists public.push_subs (
  endpoint    text primary key,
  owner       text not null,
  p256dh      text not null,
  auth        text not null,
  lang        text not null default 'vi',
  created_at  timestamptz not null default now()
);
alter table public.push_subs enable row level security;
create index if not exists push_subs_owner_idx on public.push_subs (owner);

-- The site's VAPID key pair (identifies this site to the push services). Made by the server the first time it is
-- needed, unless VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY are set on Vercel. Only the server can read it.
create table if not exists public.push_keys (
  id           smallint primary key default 1 check (id = 1),
  public_key   text not null,
  private_key  text not null,
  created_at   timestamptz not null default now()
);
alter table public.push_keys enable row level security;

grant select, insert, update, delete on public.push_subs, public.push_keys to service_role;

-- Security hardening (Supabase advisors):
-- record_open above pins its search_path. rls_auto_enable() is the event-trigger helper Supabase's dashboard may add
-- to turn RLS on for new tables; it only runs as a trigger, so nobody needs to call it through /rest/v1/rpc.
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

-- ---------- Imported HTML designs ----------
-- One per owner: an HTML invitation made elsewhere, cleaned on import (lib/custom-html.ts) and shown to guests in a
-- sandboxed iframe (app/frame/route.ts). enabled = guests see it instead of the built-in template. scripts = keep
-- the file's own JavaScript (main admin only). draft = the version being edited on /admin/design, for its preview.
create table if not exists public.custom_designs (
  owner          text primary key,
  html           text not null default '' check (length(html) <= 4194304),
  enabled        boolean not null default false,
  scripts        boolean not null default false,
  name           text not null default '',
  draft          text not null default '' check (length(draft) <= 4194304),
  draft_scripts  boolean not null default false,
  updated_at     timestamptz not null default now()
);
-- js_allowed: the main admin let this friend keep their file's JavaScript (/admin/users "Allow JS").
alter table public.custom_designs add column if not exists js_allowed boolean not null default false;
alter table public.custom_designs enable row level security;
grant select, insert, update, delete on public.custom_designs to service_role;

-- Shared design gallery: an owner offers their HTML design to everyone ("Chia sẻ mẫu" on /admin/design). The copy is
-- stripped of their personal info (lib/shared-designs.ts) and waits for the main admin (/admin/gallery). Approved
-- ones are listed for every account, credited to author. scripts = the copy kept JavaScript, js_approved = the main
-- admin approved that JavaScript too (js_hash = its fingerprint: others may run exactly that code).
create table if not exists public.shared_designs (
  id           text primary key,
  owner        text not null,
  author       text not null default '',
  title        text not null default '',
  html         text not null check (length(html) <= 4194304),
  scripts      boolean not null default false,
  js_hash      text not null default '',
  js_approved  boolean not null default false,
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at   timestamptz not null default now(),
  reviewed_at  timestamptz
);
create index if not exists shared_designs_status_idx on public.shared_designs (status, created_at desc);
alter table public.shared_designs enable row level security;
grant select, insert, update, delete on public.shared_designs to service_role;

-- Account requests from the public home page ("Xin tài khoản"). Anyone can send one through the site's server (rate
-- limited, honeypot); only the server reads them with the secret key. The main admin handles them at /admin/users.
-- They hold a stranger's contact details, so the site deletes them 60 days after they were sent (lib/purge.ts).
create table if not exists public.account_requests (
  id          text primary key,
  name        text not null check (length(name) between 2 and 60),
  username    text not null default '' check (length(username) <= 24),
  school      text not null default '' check (length(school) <= 80),
  ceremony    text not null default '' check (length(ceremony) <= 40),
  contact     text not null check (length(contact) between 5 and 120),
  note        text not null default '' check (length(note) <= 500),
  lang        text not null default 'vi' check (lang in ('vi', 'en')),
  status      text not null default 'new' check (status in ('new', 'done', 'dismissed')),
  created_at  timestamptz not null default now()
);
create index if not exists account_requests_created_idx on public.account_requests (created_at desc);
alter table public.account_requests enable row level security;
revoke all on public.account_requests from anon, authenticated;
grant select, insert, update, delete on public.account_requests to service_role;
