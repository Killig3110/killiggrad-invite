# 6. To do

## For Thanh Duy
- [ ] Set `ADMIN_PASSWORD` and enable Vercel Blob (see 04), then Redeploy.
- [ ] Create the Supabase project and set `GUEST_LINK_SECRET`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` on Vercel (see 04).
- [ ] Remake links sent before signing (the generator offers it).
- [ ] After the replies PR: run `supabase/schema.sql` again in Supabase (adds the RSVP, guestbook and opens tables).
- [ ] After the contact and check-in PR: run `supabase/schema.sql` again (adds the check-in table and private bucket), and fill in Zalo / Messenger / phone at `/admin/content`.
- [ ] After the accounts PR: run `supabase/schema.sql` again (adds the `accounts` table and `guests.owner`), then add friends at `/admin/users`.
- [ ] Send the missing details and photos (see 05), or enter them at `/admin/content`.
- [ ] Review the mockup of the new link generator page (https://claude.ai/artifact/C6jibXJk59izBPBQGxSNmf).

## Possible next work
- Delete old photo files on Blob when they are removed from the album.
- Done so far: signed links and guest list, RSVP and moderated guestbook, open tracking, Zalo/Messenger/phone buttons, private check-in photos, admin stats page, per-template preview images, live preview in admin, redesigned Send invites page with a sent tracker.

## Known limitations
- Deleting a guest does not invalidate a link already sent; only changing `GUEST_LINK_SECRET` does (and that invalidates all of them).
- Supabase free projects pause after 7 days without requests (Restore in the dashboard).
- Zalo/Messenger cache preview images: after editing the content, already-sent links may show the old image for a while.
- Friends can't pick their own username or recover a forgotten password themselves; the owner resets it at `/admin/users`. Photos a deleted friend uploaded stay in Vercel Blob.
