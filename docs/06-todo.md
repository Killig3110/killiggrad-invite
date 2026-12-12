# 6. To do

## For Thanh Duy
- [ ] Set `ADMIN_PASSWORD` and enable Vercel Blob (see 04), then Redeploy.
- [ ] Create the Supabase project and set `GUEST_LINK_SECRET`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` on Vercel (see 04).
- [ ] Remake links sent before signing (the generator offers it).
- [ ] After the replies PR: run `supabase/schema.sql` again in Supabase (adds the RSVP, guestbook and opens tables).
- [ ] After the contact and check-in PR: run `supabase/schema.sql` again (adds the check-in table and private bucket), and fill in Zalo / Messenger / phone at `/admin/content`.
- [ ] Send the missing details and photos (see 05), or enter them at `/admin/content`.
- [ ] Review the mockup of the new link generator page (https://claude.ai/artifact/C6jibXJk59izBPBQGxSNmf).

## Possible next work
- Redesign the link generator page following the vintage mockup.
- Delete old photo files on Blob when they are removed from the album.
- Preview the card inside the admin form (currently opens a new tab).
- Per-template `/og` preview images (the `?t=` parameter exists; all templates currently share the envelope style).
- Feature package in progress (small PRs): RSVP and guestbook with admin approval, open tracking with a visible note, Zalo/Messenger/phone buttons, private check-in photos, admin stats page, per-template preview images and a live preview in admin. Signed links, the guest list, RSVP, guestbook, open tracking, contact buttons, check-in photos and the admin stats page are done.

## Known limitations
- Deleting a guest does not invalidate a link already sent; only changing `GUEST_LINK_SECRET` does (and that invalidates all of them).
- Supabase free projects pause after 7 days without requests (Restore in the dashboard).
- Zalo/Messenger cache preview images: after editing the content, already-sent links may show the old image for a while.
- One shared admin password, no multiple accounts.
