# 6. To do

## For Thanh Duy
- [ ] Set `ADMIN_PASSWORD` and enable Vercel Blob (see 04), then Redeploy.
- [ ] Create the Supabase project and set `GUEST_LINK_SECRET`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` on Vercel (see 04).
- [ ] Remake links sent before signing (the generator offers it).
- [ ] After the replies PR: run `supabase/schema.sql` again in Supabase (adds the RSVP, guestbook and opens tables).
- [ ] After the contact and check-in PR: run `supabase/schema.sql` again (adds the check-in table and private bucket), and fill in Zalo / Messenger / phone at `/admin/content`.
- [ ] Send the missing details and photos (see 05), or enter them at `/admin/content`.
- [ ] After the friend accounts PR: run `supabase/schema.sql` again in Supabase (adds the `accounts` table and an `owner` column to every table; existing rows become yours). Then create accounts at `/admin/users`.
- [ ] After the ceremony day PR: run `supabase/schema.sql` again (adds caption/share columns to `checkins` and the `presence` and `chats` tables). Then add meeting spots and a map at `/admin/day`.
- [ ] After the guest UI PR: no schema change. Wishes written earlier that were never approved stay hidden; show them at `/admin/guestbook` if you want them on the invite. If a friend's invite has no English, turn English off (or on) in the English section of `/admin/content`.
- [ ] After the account deletion PR: run `supabase/schema.sql` again (adds `accounts.delete_at`) and set `CRON_SECRET` on Vercel (see 04) so overdue deleted accounts are purged daily.
- [ ] After the own HTML design PR: run `supabase/schema.sql` again (adds the `custom_designs` table, its `js_allowed` column and the `shared_designs` table). Then upload a design at `/admin/design`; allow JS for trusted friends at `/admin/users`.
- [ ] After the account requests PR: run `supabase/schema.sql` again (adds the `account_requests` table). The home page's "Xin tài khoản" button now opens a form; requests show at the top of `/admin/users` and send a push to the main admin.
- [ ] After the ceremony: upload ceremony photos at `/admin/recap` (no schema change). Recap turns on by itself the day after the ceremony once a photo is up, or switch it on there.
- [ ] Review the mockup of the new link generator page (https://claude.ai/artifact/C6jibXJk59izBPBQGxSNmf).

## Possible next work
- Done so far: push notifications for the admin (Web Push), live updates through Supabase Realtime (chat, wishes, photos, admin menu), signed links and guest list, RSVP and moderated guestbook, open tracking, Zalo/Messenger/phone buttons, private check-in photos, admin stats page, per-template preview images, live preview in admin, redesigned Send invites page with a sent tracker, unused Blob photos deleted on save, burst limits on what guests send.

## Possible next work (recap)
- A recap HTML import for owners with their own HTML design (placeholders for photos, wishes, numbers), like the invite design.
- Let guests add their own photos after the ceremony; detect the tempo of a guest's own music so the cuts land on its beat (it now uses a fixed 110 BPM grid).

## Possible next work (notifications)
- Email as a second channel for owners who never turn on push.
- Push for guests (e.g. "Thanh Duy replied to you"); today only the owner gets push, guests see new messages live while the page is open.

## Known limitations
- Admin badges count from when the owner last opened each page on that browser; another browser starts counting from its first visit.
- Deleting a guest does not invalidate a link already sent; only changing `GUEST_LINK_SECRET` does (and that invalidates all of them).
- Supabase free projects pause after 7 days without requests (Restore in the dashboard).
- Zalo/Messenger cache preview images: after editing the content, already-sent links may show the old image for a while.
- The main admin's password is `ADMIN_PASSWORD` on Vercel; friend accounts live in Supabase and need it set up.
- A friend's username can't be changed (it is their invite's address and the key their data is filed under).
- "Sent" marks on the Send invites page are kept per browser, not per account.
