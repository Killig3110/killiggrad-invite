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
- [ ] Review the mockup of the new link generator page (https://claude.ai/artifact/C6jibXJk59izBPBQGxSNmf).

## Possible next work
- Delete old photo files on Blob when they are removed from the album.
- Done so far: signed links and guest list, RSVP and moderated guestbook, open tracking, Zalo/Messenger/phone buttons, private check-in photos, admin stats page, per-template preview images, live preview in admin, redesigned Send invites page with a sent tracker.

## Known limitations
- Deleting a guest does not invalidate a link already sent; only changing `GUEST_LINK_SECRET` does (and that invalidates all of them).
- Supabase free projects pause after 7 days without requests (Restore in the dashboard).
- Zalo/Messenger cache preview images: after editing the content, already-sent links may show the old image for a while.
- The main admin's password is `ADMIN_PASSWORD` on Vercel; friend accounts live in Supabase and need it set up.
- A friend's username can't be changed (it is their invite's address and the key their data is filed under).
- "Sent" marks on the Send invites page are kept per browser, not per account.
